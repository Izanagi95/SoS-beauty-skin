"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n/client";
import { largeImageUrl } from "@/lib/ui/large-image";
import { Icon } from "./Icon";

const MAX_SCALE = 5;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Rende ingrandibile una foto: un tocco la apre a schermo intero sopra la pagina, senza navigare.
 * Dentro una scheda-link il tocco sulla foto apre lo zoom, il resto della scheda porta al prodotto.
 */
export function ZoomableImage({
  src,
  alt,
  children,
  className = "",
}: {
  src: string | null;
  alt: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  if (!src) return <>{children}</>;
  const show = (e: { preventDefault(): void; stopPropagation(): void }) => {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  };
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label={alt ? t(`Ingrandisci la foto: ${alt}`, `Enlarge photo: ${alt}`) : t("Ingrandisci la foto", "Enlarge photo")}
        className={`group relative inline-flex cursor-zoom-in rounded-xl focus-visible:outline-2 focus-visible:outline-accent ${className}`}
        onClick={show}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && show(e)}
      >
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute right-1 bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white opacity-80 transition-opacity group-hover:opacity-100"
        >
          <Icon name="zoom" className="h-3.5 w-3.5" />
        </span>
      </span>
      {open && <Lightbox src={src} alt={alt} onClose={() => setOpen(false)} />}
    </>
  );
}

function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [cur, setCur] = useState(() => largeImageUrl(src));
  const { t } = useI18n();
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; s: number } | null>(null);
  const lastTap = useRef(0);
  const moved = useRef(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Il tasto indietro del telefono chiude la foto invece di lasciare la pagina
  const closedByBack = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    // Una sola voce in cronologia anche se l'effetto parte due volte (modalità sviluppo)
    if (!window.history.state?.__zoom) {
      window.history.pushState({ ...window.history.state, __zoom: true }, "", window.location.href);
    }
    const onPop = () => {
      closedByBack.current = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const close = useCallback(() => {
    if (!closedByBack.current) window.history.back(); // toglie la voce aggiunta; popstate chiude
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    const scrollY = window.scrollY;
    document.body.style.overflow = "hidden";
    // Alla chiusura la lista resta esattamente dov'era (il tasto indietro tenderebbe a riportarla su)
    const prevRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const restore = () => {
      // Browser e router possono riportare su la pagina poco dopo il "indietro": riapplica per un attimo,
      // ma smetti appena la persona scorre da sé
      let userMoved = false;
      const stop = () => (userMoved = true);
      window.addEventListener("wheel", stop, { once: true, passive: true });
      window.addEventListener("touchstart", stop, { once: true, passive: true });
      const start = performance.now();
      const tick = () => {
        if (userMoved) return;
        if (Math.abs(window.scrollY - scrollY) > 1) window.scrollTo(0, scrollY);
        if (performance.now() - start < 600) requestAnimationFrame(tick);
        else {
          window.history.scrollRestoration = prevRestoration;
          window.removeEventListener("wheel", stop);
          window.removeEventListener("touchstart", stop);
        }
      };
      tick();
    };
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      restore();
    };
  }, [close]);

  const toggleZoom = (cx: number, cy: number) =>
    setView((v) => {
      if (v.s > 1) return { s: 1, x: 0, y: 0 };
      // Ingrandisce verso il punto toccato
      const s = 2.5;
      return { s, x: (window.innerWidth / 2 - cx) * (s - 1), y: (window.innerHeight / 2 - cy) * (s - 1) };
    });

  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || t("Foto ingrandita", "Enlarged photo")}
      className="fixed inset-0 z-[100] flex touch-none items-center justify-center bg-black/90 select-none"
      // Nell'albero di React la finestra sta dentro la scheda-link: i clic qui non devono aprire il prodotto
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        moved.current = false;
        setDragging(true);
        if (pointers.current.size === 2) pinch.current = { dist: dist(), s: view.s };
      }}
      onPointerMove={(e) => {
        const p = pointers.current.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2 && pinch.current) {
          const s = clamp((pinch.current.s * dist()) / pinch.current.dist, 1, MAX_SCALE);
          setView((v) => (s === 1 ? { s, x: 0, y: 0 } : { ...v, s }));
        } else if (pointers.current.size === 1 && view.s > 1) {
          setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
        }
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinch.current = null;
        if (!pointers.current.size) setDragging(false);
        if (moved.current || pointers.current.size) return;
        const now = Date.now();
        if (now - lastTap.current < 300) {
          lastTap.current = 0;
          toggleZoom(e.clientX, e.clientY);
        } else {
          lastTap.current = now;
          // Tocco singolo fuori dalla foto, non ingrandita: chiude
          const onImage = (e.target as HTMLElement).tagName === "IMG";
          if (!onImage && view.s === 1) setTimeout(() => lastTap.current === now && close(), 300);
        }
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        pinch.current = null;
        if (!pointers.current.size) setDragging(false);
      }}
      onWheel={(e) =>
        setView((v) => {
          const s = clamp(v.s * Math.exp(-e.deltaY * 0.002), 1, MAX_SCALE);
          return s === 1 ? { s, x: 0, y: 0 } : { ...v, s };
        })
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cur}
        alt={alt}
        draggable={false}
        onError={() => cur !== src && setCur(src)}
        className="max-h-[85dvh] max-w-[94vw] rounded-lg bg-white object-contain"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
          transition: dragging ? "none" : "transform 150ms ease-out",
        }}
      />
      <button
        ref={closeBtn}
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={close}
        aria-label={t("Chiudi", "Close")}
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <Icon name="close" className="h-6 w-6" />
      </button>
      <p className="pointer-events-none absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] px-4 text-center text-xs text-white/70">
        {view.s > 1
          ? t("Trascina per spostarti · doppio tocco per tornare", "Drag to move around · double-tap to go back")
          : t("Due dita o doppio tocco per ingrandire", "Pinch or double-tap to zoom")}
      </p>
    </div>,
    document.body,
  );
}
