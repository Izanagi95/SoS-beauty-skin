import Image from "next/image";
import { Icon } from "./Icon";

export function ProductImage({
  src,
  alt,
  size,
  className = "",
  priority = false,
}: {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
}) {
  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent/40 ${className}`}
        aria-hidden
      >
        <Icon name="camera" className="h-1/3 w-1/3" />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      // Le foto OBF sono già piccole (400 px): servirle direttamente evita costi di ottimizzazione
      unoptimized
      // Cornice bianca uguale per tutte: le foto con sfondo grigio o colorato non stonano accanto alle altre
      className={`shrink-0 rounded-xl bg-white object-contain p-[6%] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
