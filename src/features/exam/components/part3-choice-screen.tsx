"use client";

import { useState } from "react";
import { Check, Diamond, User } from "lucide-react";
import { useProfile } from "@/features/account/api";
import { cn } from "@/lib/utils/cn";
import type { Part3Option } from "../types";

interface Part3ChoiceScreenProps {
  blueprintName: string;
  options: Part3Option[];
  onConfirm: (option: Part3Option) => void;
}

/**
 * Man chon to hop Phan thi thu 3 (Khoa hoc hoac Tieng Anh) - C7.
 * Chon xong chuyen sang man cho Phan 3 (C2), bam BAT DAU moi tinh gio.
 */
export function Part3ChoiceScreen({
  blueprintName,
  options,
  onConfirm,
}: Part3ChoiceScreenProps) {
  const profile = useProfile();
  const [selectedCode, setSelectedCode] = useState<string>(options[0]?.code ?? "");

  const selectedOption = options.find((o) => o.code === selectedCode) ?? null;

  return (
    <main className="min-h-dvh bg-[#e9ecef] p-3 sm:p-5">
      <div className="mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full flex-col border border-[#c8cdd3] bg-white sm:min-h-[calc(100dvh-2.5rem)]">
        {/* Thanh tieu de rut gon */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#d6d6d6] bg-[#eeeeee] px-4 sm:px-6">
          <div
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#195324] font-[Georgia,'Times_New_Roman',Times,serif] text-[12px] font-bold tracking-tight text-white"
          >
            HSA
          </div>

          <p className="min-w-0 truncate text-center font-[Georgia,'Times_New_Roman',Times,serif] text-[13px] font-bold tracking-wide text-[#4a4a4a] uppercase sm:text-[14px]">
            {blueprintName}
          </p>

          <div
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[#d4d4d4] bg-[#e2e2e2] text-[#555555]"
            aria-label={profile.data?.fullName ?? "Thí sinh"}
          >
            {profile.data?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.data.avatarUrl}
                alt={profile.data.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="size-4" aria-hidden="true" />
            )}
          </div>
        </header>

        {/* Noi dung chon to hop */}
        <section className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col px-4 py-6 text-center font-[Georgia,'Times_New_Roman',Times,serif] sm:px-8">
          <div className="flex items-center justify-center gap-3 text-[#2e7d32]" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, idx) => (
              <Diamond key={idx} className="size-4 fill-[#e8f5e9] stroke-[#2e7d32]" />
            ))}
          </div>

          <p className="mt-4 text-[14px] text-[#111827]">
            Kích chọn một trong các phần thi sau đây
          </p>
          <p className="mt-0.5 text-[13px] text-[#4b5563] italic">
            (Phần thi được chọn có nền màu hồng, phần thi không được chọn có nền màu xanh)
          </p>

          <div
            role="radiogroup"
            aria-label="Chọn tổ hợp Phần thi thứ 3"
            className="mt-5 space-y-2"
          >
            {options.map((opt) => {
              const isSelected = opt.code === selectedCode;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedCode(opt.code)}
                  className={cn(
                    "flex min-h-[60px] w-full cursor-pointer items-center justify-center gap-3 rounded-[2px] border px-4 py-3 text-[17px] font-bold tracking-wide uppercase transition-colors sm:text-[20px]",
                    isSelected
                      ? "border-[#e6cfa8] bg-[#f5e6cc] text-[#2e6b24]"
                      : "border-[#d4e3f2] bg-[#e8f1fa] text-[#3f6f3f] hover:bg-[#dce9f7]",
                  )}
                >
                  {isSelected && <Check className="size-5 shrink-0 stroke-[3]" aria-hidden />}
                  <span>
                    {opt.code}: {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col items-center gap-2 pb-4 font-sans">
            <button
              type="button"
              disabled={!selectedOption}
              onClick={() => selectedOption && onConfirm(selectedOption)}
              className="h-10 min-w-[140px] cursor-pointer rounded-[4px] bg-[#2a6b23] px-7 text-[14px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#22581c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              XÁC NHẬN
            </button>
            <p className="text-[12px] text-[#555555]">
              Sau khi xác nhận, bạn không thể đổi tổ hợp.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
