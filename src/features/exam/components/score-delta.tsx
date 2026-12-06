import { TrendingDown, TrendingUp } from "lucide-react";
import { formatScore } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/** "▲ +12 so với lần trước" (xanh) / "▼ -5" (do). */
export function ScoreDelta({
  delta,
  className,
  suffix = "so với lần trước",
}: {
  delta: number;
  className?: string;
  suffix?: string;
}) {
  const up = delta >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
        up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {up ? "+" : ""}
      {formatScore(delta)} {suffix}
    </span>
  );
}
