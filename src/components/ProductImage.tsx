import Image from "next/image";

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
        className={`flex shrink-0 items-center justify-center rounded-xl bg-border/60 text-xs text-muted ${className}`}
        aria-hidden
      >
        Nessuna foto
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
      className={`shrink-0 rounded-xl bg-white object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
