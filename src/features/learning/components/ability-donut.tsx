import { cn } from "@/lib/utils/cn";
import { MASTERY_LABEL, type MasteryLevel } from "../types";

const SEGMENTS: { level: MasteryLevel; color: string; dot: string }[] = [
  { level: "SOLID", color: "var(--mastery-solid)", dot: "bg-mastery-solid" },
  { level: "NEEDS_WORK", color: "var(--mastery-needs-work)", dot: "bg-mastery-needs-work" },
  { level: "WEAK", color: "var(--mastery-weak)", dot: "bg-mastery-weak" },
  { level: "INSUFFICIENT_DATA", color: "#cbd5e1", dot: "bg-slate-300" },
];

/** Donut 4 muc nang luc + chu thich; co bang so lieu an cho trinh doc man hinh. */
export function AbilityDonut({
  counts,
  className,
}: {
  counts: Partial<Record<MasteryLevel, number>>;
  className?: string;
}) {
  const total = SEGMENTS.reduce((s, x) => s + (counts[x.level] ?? 0), 0);
  const size = 200;
  const stroke = 24;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = total > 1 ? 3 : 0;
  let offset = 0;

  return (
    <div className={className}>
      <div className="relative mx-auto" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
          {total > 0 &&
            SEGMENTS.map(({ level, color }) => {
              const len = ((counts[level] ?? 0) / total) * c;
              if (len <= 0) return null;
              const el = (
                <circle
                  key={level}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={color}
                  strokeWidth={stroke}
                  strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[40px] leading-none font-bold tabular-nums">{total}</span>
          <span className="text-muted-foreground mt-1 text-sm">Chuyên đề</span>
        </div>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3">
        {SEGMENTS.map(({ level, dot }) => (
          <li
            key={level}
            className="bg-background flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className={cn("size-2.5 shrink-0 rounded-full", dot)} aria-hidden />
              <span className="leading-tight">{MASTERY_LABEL[level]}</span>
            </span>
            <span className="font-semibold tabular-nums">{counts[level] ?? 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
