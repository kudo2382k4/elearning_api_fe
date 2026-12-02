import * as React from "react";
import { CircleAlert } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

/** Nhãn + ô nhập + lỗi; lỗi gắn với ô qua aria-describedby. */
export function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint
      )}
    </div>
  );
}

/** Input có icon trái/phải; trạng thái lỗi viền đỏ, nền hồng nhạt như thiết kế. */
export function IconInput({
  className,
  leftIcon,
  right,
  invalid,
  ...props
}: React.ComponentProps<"input"> & {
  leftIcon?: React.ReactNode;
  right?: React.ReactNode;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      {leftIcon && (
        <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 [&_svg]:size-5">
          {leftIcon}
        </span>
      )}
      <input
        aria-invalid={invalid || undefined}
        className={cn(
          "border-input bg-card placeholder:text-muted-foreground focus-visible:ring-ring h-12 w-full rounded-md border px-4 text-[15px] transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 aria-invalid:bg-red-50/60",
          leftIcon && "pl-11",
          right && "pr-12",
          className,
        )}
        {...props}
      />
      {right && <span className="absolute top-1/2 right-2 -translate-y-1/2">{right}</span>}
    </div>
  );
}
