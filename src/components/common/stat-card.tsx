import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/** The so lieu: nhan nho, so lon (+ don vi), dong phu; icon goc phai. */
export function StatCard({
  label,
  value,
  unit,
  sub,
  icon: Icon,
  iconClassName = "bg-primary-soft text-primary",
  className,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  iconClassName?: string;
  className?: string;
}) {
  return (
    <Card className={cn("flex flex-col p-5", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground text-sm">{label}</p>
        {Icon && (
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", iconClassName)}>
            <Icon className="size-5" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-2 flex items-baseline gap-1.5">
        <span className="text-[32px] leading-tight font-bold tabular-nums sm:text-[36px]">{value}</span>
        {unit && <span className="text-muted-foreground text-sm">{unit}</span>}
      </p>
      {sub && <div className="mt-2 text-[13px]">{sub}</div>}
    </Card>
  );
}
