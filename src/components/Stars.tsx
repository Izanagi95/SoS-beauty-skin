import { getI18n } from "@/lib/i18n/server";
import { StarIcon } from "./Icon";

const SIZES: Record<string, string> = { "text-sm": "h-3.5 w-3.5", "text-base": "h-4 w-4", "text-lg": "h-[18px] w-[18px]","text-xl": "h-5 w-5" };

export async function Stars({ value, size = "text-base" }: { value: number; size?: string }) {
  const { t } = await getI18n();
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex gap-0.5" aria-label={t(`${value.toFixed(1)} su 5`, `${value.toFixed(1)} out of 5`)} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} fill={Math.max(0, Math.min(1, rounded - (i - 1)))} className={SIZES[size] ?? SIZES["text-base"]} />
      ))}
    </span>
  );
}
