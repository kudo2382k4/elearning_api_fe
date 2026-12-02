import { cn } from "@/lib/utils/cn";

/** Thanh tien do ngang bo tron; value 0..1. */
export function ProgressBar({
  value,
  className,
  barClassName = "bg-primary",
  label,
  dashed = false,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
  dashed?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={cn(
        "bg-primary-soft h-2 w-full overflow-hidden rounded-full",
        dashed && "border-mastery-none/40 border border-dashed bg-transparent",
        className,
      )}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Vong tron tien do (SVG); value 0..1. */
export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  className,
  trackClassName = "stroke-primary-soft",
  barClassName = "stroke-primary",
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  trackClassName?: string;
  barClassName?: string;
  children?: React.ReactNode;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={label}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className={trackClassName}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          className={barClassName}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}

/** Tieu de card co vach mau ben trai (theo mock-up). */
export function SectionTitle({
  children,
  accent = "bg-primary",
  aside,
  className,
}: {
  children: React.ReactNode;
  accent?: string;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="flex items-center gap-2.5 text-base font-semibold">
        <span className={cn("h-5 w-1.5 rounded-full", accent)} aria-hidden />
        {children}
      </h2>
      {aside && <div className="text-muted-foreground text-[13px]">{aside}</div>}
    </div>
  );
}
