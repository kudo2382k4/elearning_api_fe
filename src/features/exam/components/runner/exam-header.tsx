"use client";

import { Check, Clock, User } from "lucide-react";
import { useProfile } from "@/features/account/api";
import { cn } from "@/lib/utils/cn";
import { formatExamClock } from "../../lib/group-questions";
import type { PartView } from "../../types";

export function formatRunnerPartTitle(part: { partNo: number; title: string }): string {
  const upper = part.title.trim().toUpperCase();
  if (part.partNo === 1 && upper.includes("TOÁN HỌC") && !upper.includes("TƯ DUY")) {
    return "TOÁN HỌC VÀ XỬ LÝ SỐ LIỆU (TƯ DUY ĐỊNH LƯỢNG)";
  }
  if (part.partNo === 2 && upper.includes("NGÔN NGỮ") && !upper.includes("TƯ DUY")) {
    return "NGÔN NGỮ - VĂN HỌC (TƯ DUY ĐỊNH TÍNH)";
  }
  return upper;
}

interface ExamHeaderProps {
  blueprintName: string;
  parts: PartView[];
  currentPart: number;
  partTitle: string;
  secondsLeft: number | null;
}

/** Thanh tieu de phong thi day du: logo + tien do 3 phan + ten phan thi + dong ho do + avatar. */
export function ExamHeader({
  blueprintName,
  parts,
  currentPart,
  partTitle,
  secondsLeft,
}: ExamHeaderProps) {
  const profile = useProfile();
  const lowWarning = secondsLeft != null && secondsLeft < 300;
  const criticalWarning = secondsLeft != null && secondsLeft < 60;

  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#d6d6d6] bg-[#eeeeee] px-4 py-2 sm:flex-nowrap sm:px-6">
      {/* Trai: Logo HSA + 3 icon tien do + so phan lon */}
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#195324] font-[Georgia,'Times_New_Roman',Times,serif] text-[11px] font-bold tracking-tight text-white"
        >
          HSA
        </div>

        <div className="flex items-center gap-1.5" aria-label="Tiến độ các phần thi">
          {parts.map((p) => {
            const isDone = p.status === "LOCKED";
            const isActive = p.partNo === currentPart;
            return (
              <span
                key={p.partNo}
                title={`Phần ${p.partNo}: ${p.title}`}
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-[11px] font-bold text-white",
                  isDone
                    ? "bg-[#2e7d32]"
                    : isActive
                      ? "bg-[#1d4ed8]"
                      : "bg-[#9ca3af]",
                )}
              >
                {isDone ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : p.partNo}
              </span>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="ml-1 border-l border-[#cccccc] pl-3 font-[Georgia,'Times_New_Roman',Times,serif] text-[28px] leading-none font-bold text-[#1f561c]"
        >
          {currentPart}
        </span>
      </div>

      {/* Giua: Tieu de de + vien thuoc ten phan gach chan do */}
      <div className="order-3 flex w-full min-w-0 flex-col items-center sm:order-none sm:w-auto sm:flex-1">
        <p className="max-w-full truncate text-center font-[Georgia,'Times_New_Roman',Times,serif] text-[12px] font-bold tracking-wide text-[#555555] uppercase sm:text-[13px]">
          {blueprintName}
        </p>
        <div className="mt-1 inline-flex max-w-full items-center rounded-full border-b-2 border-[#d9302c] bg-[#78b6e6] px-4 py-0.5 shadow-2xs">
          <span className="truncate text-[11px] font-bold tracking-wide text-white uppercase sm:text-[12px]">
            {formatRunnerPartTitle({ partNo: currentPart, title: partTitle })}
          </span>
        </div>
      </div>

      {/* Phai: Dong ho do + avatar */}
      <div className="flex items-center gap-3">
        {secondsLeft != null && (
          <div
            className={cn(
              "flex items-center gap-1.5 text-[#d9302c] tabular-nums",
              lowWarning && "animate-pulse",
            )}
            aria-label={`Thời gian còn lại ${formatExamClock(secondsLeft)}`}
          >
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            <span
              className={cn(
                "text-[20px] leading-none tracking-tight sm:text-[22px]",
                criticalWarning ? "font-extrabold" : "font-bold",
              )}
            >
              {formatExamClock(secondsLeft)}
            </span>
          </div>
        )}

        <div
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[#d4d4d4] bg-[#e2e2e2] text-[#555555]"
          title={profile.data?.fullName ?? "Thí sinh"}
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
      </div>
    </header>
  );
}
