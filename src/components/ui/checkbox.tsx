import * as React from "react";
import { cn } from "@/lib/utils/cn";

export function Checkbox({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <input
      type="checkbox"
      className={cn(
        "border-input accent-primary focus-visible:ring-ring size-5 shrink-0 cursor-pointer rounded border focus-visible:ring-2 focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}
