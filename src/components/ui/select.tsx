import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Select gốc của trình duyệt (dễ dùng trên mobile, có bàn phím), kèm icon trái tuỳ chọn. */
export function NativeSelect({
  className,
  icon,
  children,
  ...props
}: React.ComponentProps<"select"> & { icon?: React.ReactNode }) {
  return (
    <div className="relative">
      {icon && (
        <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 [&_svg]:size-5">
          {icon}
        </span>
      )}
      <select
        data-slot="select"
        className={cn(
          "border-input bg-card focus-visible:ring-ring aria-invalid:border-destructive h-12 w-full appearance-none rounded-md border pr-10 text-[15px] focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
          icon ? "pl-11" : "pl-4",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2" />
    </div>
  );
}
