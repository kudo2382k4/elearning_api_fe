"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

/** Bo thanh phan nho gon cho khu quan tri: chu 14px, bang 13px, vien manh thay bong do. */

export interface Crumb {
  label: string;
  href?: string;
}

export function AdminPageHeader({
  crumbs,
  title,
  meta,
  actions,
  className,
}: {
  crumbs?: Crumb[];
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-5 flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Đường dẫn" className="mb-1.5 text-[13px] text-slate-500">
            <ol className="flex flex-wrap items-center gap-1">
              {crumbs.map((c, i) => (
                <li key={`${c.label}-${i}`} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3.5 text-slate-400" aria-hidden />}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-slate-900 hover:underline">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="flex flex-wrap items-center gap-2 text-[22px] font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {meta && <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px]">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-slate-200 bg-white", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
          {title && (
            <h2 className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">{title}</h2>
          )}
          {actions}
        </div>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Chip({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}

export function ComingSoon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase",
        className,
      )}
    >
      Sắp ra mắt
    </span>
  );
}

export const inputClass =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:outline-none disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-500 aria-invalid:ring-red-200";

export function TextInput({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function TextArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea className={cn(inputClass, "h-auto min-h-20 py-2 leading-relaxed", className)} {...props} />
  );
}

export function SmallSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(inputClass, "appearance-none pr-8")} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/** Nhan + o + loi (loi gan voi o qua aria-describedby do noi goi dat). */
export function FormRow({
  id,
  label,
  required,
  error,
  hint,
  className,
  children,
}: {
  id?: string;
  label: React.ReactNode;
  required?: boolean;
  error?: string | null;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-[13px] font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          className="flex items-start gap-1 text-[13px] text-red-600"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
  size = "md",
  id,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: "sm" | "md";
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onCheckedChange(!checked);
      }}
      className={cn(
        "focus-visible:ring-primary/40 relative inline-flex shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
        size === "sm" ? "h-4 w-7" : "h-5 w-9",
        checked ? "bg-primary" : "bg-slate-300",
      )}
    >
      <span
        className={cn(
          "inline-block rounded-full bg-white shadow transition-transform",
          size === "sm" ? "size-3" : "size-4",
          checked ? (size === "sm" ? "translate-x-3.5" : "translate-x-4.5") : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
  label,
}: {
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded px-3 py-1.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed",
            value === o.value
              ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
              : "text-slate-600 hover:text-slate-900",
            disabled && value !== o.value && "opacity-50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** "1–20 / 1.240" + chon so dong + trang truoc/sau. */
export function Pagination({
  page,
  size,
  total,
  totalPages,
  onPage,
  onSize,
  sizes = [20, 50, 100],
}: {
  page: number;
  size: number;
  total: number;
  totalPages: number;
  onPage: (p: number) => void;
  onSize?: (s: number) => void;
  sizes?: readonly number[];
}) {
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-2.5 text-[13px] text-slate-600">
      <span className="tabular-nums">
        {formatNumber(from)}–{formatNumber(to)} / {formatNumber(total)}
      </span>
      <div className="flex items-center gap-3">
        {onSize && (
          <label className="flex items-center gap-1.5">
            Số dòng
            <select
              value={size}
              onChange={(e) => onSize(Number(e.target.value))}
              className="h-7 rounded border border-slate-300 bg-white px-1.5 text-[13px]"
            >
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            className="size-7 px-0"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-14 text-center tabular-nums">
            {page} / {Math.max(1, totalPages)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            className="size-7 px-0"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
            aria-label="Trang sau"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function EmptyFiltered({
  message = "Không có kết quả khớp bộ lọc",
  onClear,
}: {
  message?: string;
  onClear?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-14 text-center text-sm text-slate-500">
      <SearchX className="size-8 text-slate-300" aria-hidden />
      <p className="font-medium text-slate-700">{message}</p>
      {onClear && (
        <Button variant="secondary" size="sm" onClick={onClear}>
          Xóa lọc
        </Button>
      )}
    </div>
  );
}

/** Dialog xac nhan thao tac khong hoan tac duoc; tuy chon o ghi chu (bat buoc / khong). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  pending,
  note,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  note?: { label: string; required?: boolean; placeholder?: string; maxLength?: number };
  onConfirm: (note: string) => void;
}) {
  const [value, setValue] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const missing = !!note?.required && !value.trim();
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setValue("");
          setTouched(false);
        }
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-[460px] rounded-xl p-5">
        <DialogTitle className="pr-8 text-lg">{title}</DialogTitle>
        {description && <DialogDescription className="mt-1.5 text-sm">{description}</DialogDescription>}
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (missing) return;
            onConfirm(value);
          }}
        >
          {note && (
            <FormRow
              id="confirm-note"
              label={note.label}
              required={note.required}
              error={touched && missing ? "Vui lòng nhập lý do." : null}
            >
              <TextArea
                id="confirm-note"
                autoFocus
                value={value}
                maxLength={note.maxLength}
                placeholder={note.placeholder}
                aria-invalid={touched && missing ? true : undefined}
                onChange={(e) => setValue(e.target.value)}
              />
            </FormRow>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              className="h-9"
              variant={destructive ? "destructive" : "default"}
              disabled={pending}
            >
              {pending ? "Đang xử lý…" : confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Thoi gian tuong doi ngan: "vừa xong", "5 phút trước", "3 ngày trước", sau 30 ngay hien ngay. */
export function relativeTime(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "vừa xong";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.round(h / 24);
  if (d <= 30) return `${d} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}
