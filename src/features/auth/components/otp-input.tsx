"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * 6 o nhap ma: tu nhay sang o ke, Backspace lui lai, dan ca ma (vd tu email) vao o nao cung duoc.
 * Gia tri la chuoi chu so (do dai <= length).
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  invalid,
  disabled,
  autoFocus,
  onComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onComplete?: (value: string) => void;
}) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const update = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const setAt = (i: number, d: string) => {
    const arr = digits.slice();
    arr[i] = d;
    // khong de "lo hong": cat phan sau o trong dau tien
    const joined = arr.join("");
    update(joined);
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-3" role="group" aria-label="Mã xác thực 6 chữ số">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Chữ số thứ ${i + 1}`}
          aria-invalid={invalid || undefined}
          className={cn(
            "border-input bg-card focus-visible:ring-ring h-14 w-11 rounded-lg border text-center text-2xl font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:h-[72px] sm:w-[60px]",
            "aria-invalid:border-destructive aria-invalid:bg-red-50/60",
          )}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "");
            if (!raw) return;
            if (raw.length > 1) {
              // dan hoac go nhanh: dien tu o hien tai tro di
              const next = (value.slice(0, i) + raw).slice(0, length);
              update(next);
              focus(next.length);
              return;
            }
            setAt(i, raw);
            focus(i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (digits[i]) {
                update(value.slice(0, i) + value.slice(i + 1));
              } else if (i > 0) {
                update(value.slice(0, i - 1) + value.slice(i));
                focus(i - 1);
              }
            } else if (e.key === "ArrowLeft") {
              focus(i - 1);
            } else if (e.key === "ArrowRight") {
              focus(i + 1);
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
            if (pasted) {
              update(pasted);
              focus(pasted.length);
            }
          }}
        />
      ))}
    </div>
  );
}
