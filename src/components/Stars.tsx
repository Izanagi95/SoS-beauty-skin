export function Stars({ value, size = "text-base" }: { value: number; size?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={`inline-flex ${size}`} aria-label={`${value.toFixed(1)} su 5`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} aria-hidden className={i <= rounded ? "text-amber-500" : i - 0.5 === rounded ? "text-amber-300" : "text-border"}>
          ★
        </span>
      ))}
    </span>
  );
}
