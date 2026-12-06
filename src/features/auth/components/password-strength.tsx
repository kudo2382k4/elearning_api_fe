import { CircleCheck, Circle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PASSWORD_RULES, passwordStrength } from "../schemas/password";

const BAR_COLOR = ["", "bg-destructive", "bg-warning", "bg-success", "bg-success"] as const;
const TEXT_COLOR = ["", "text-destructive", "text-warning", "text-success", "text-success"] as const;

/** Thanh do manh 4 nac + nhan (Yếu / Trung bình / Khá mạnh / Mạnh). */
export function PasswordStrengthBar({
  password,
  className,
  showLabel = true,
}: {
  password: string;
  className?: string;
  /** An nhan khi o dang hien loi (tranh lap thong tin). */
  showLabel?: boolean;
}) {
  const { level, label } = passwordStrength(password);
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              i <= level ? BAR_COLOR[level] : "bg-primary-soft",
            )}
          />
        ))}
      </div>
      {showLabel && level > 0 && (
        <p className={cn("text-right text-sm font-medium", TEXT_COLOR[level])} aria-live="polite">
          {label}
        </p>
      )}
    </div>
  );
}

/** Danh sach 3 dieu kien mat khau, tich xanh khi dat. */
export function PasswordRuleList({ password, className }: { password: string; className?: string }) {
  return (
    <ul className={cn("space-y-1.5 text-sm", className)} aria-label="Yêu cầu mật khẩu">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <li
            key={rule.id}
            className={cn("flex items-center gap-2", ok ? "text-success" : "text-muted-foreground")}
          >
            {ok ? (
              <CircleCheck className="size-4 shrink-0" aria-hidden />
            ) : (
              <Circle className="size-4 shrink-0" aria-hidden />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{ok ? " (đã đạt)" : " (chưa đạt)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
