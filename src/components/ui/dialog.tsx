"use client";

import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({
  className,
  children,
  hideClose = false,
  ...props
}: React.ComponentProps<typeof D.Content> & { hideClose?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px]" />
      <D.Content
        className={cn(
          "bg-card fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[600px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl shadow-2xl focus:outline-none",
          className,
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <D.Close
            className="text-foreground hover:bg-secondary focus-visible:ring-ring absolute top-5 right-5 rounded-md p-1.5 focus-visible:ring-2 focus-visible:outline-none"
            aria-label="Đóng"
          >
            <X className="size-5" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}

export const DialogTitle = ({ className, ...props }: React.ComponentProps<typeof D.Title>) => (
  <D.Title className={cn("text-2xl font-bold tracking-tight", className)} {...props} />
);

export const DialogDescription = ({ className, ...props }: React.ComponentProps<typeof D.Description>) => (
  <D.Description className={cn("text-muted-foreground text-[15px] leading-relaxed", className)} {...props} />
);
