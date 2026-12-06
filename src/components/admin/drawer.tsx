"use client";

import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Drawer phai 560–720px cho xem / sua nhanh (dua tren Radix Dialog: khoa focus, Esc de dong). */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  headerExtra,
  footer,
  children,
  className,
  onKeyDown,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-slate-900/25" />
        <D.Content
          onKeyDown={onKeyDown}
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-[min(680px,100vw)] flex-col border-l border-slate-200 bg-white shadow-2xl focus:outline-none",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="min-w-0">
              <D.Title className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">
                {title}
              </D.Title>
              {description ? (
                <D.Description className="mt-0.5 text-[13px] text-slate-500">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">Xem nhanh</D.Description>
              )}
            </div>
            <div className="flex items-center gap-1">
              {headerExtra}
              <D.Close
                className="focus-visible:ring-primary/40 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:outline-none"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </D.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
