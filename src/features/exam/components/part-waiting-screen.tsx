"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, GraduationCap, User } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { useStartExamPart } from "../api";
import type { ExamState, Part3Option, PartView } from "../types";

const ORDINAL_VI: Record<number, string> = {
  1: "nhất",
  2: "hai",
  3: "ba",
};

function formatWaitPartTitle(part: PartView): string {
  const upper = part.title.trim().toUpperCase();
  if (part.partNo === 1 && upper.includes("TOÁN HỌC") && !upper.includes("TƯ DUY")) {
    return "TOÁN HỌC VÀ XỬ LÝ SỐ LIỆU (TƯ DUY ĐỊNH LƯỢNG)";
  }
  if (part.partNo === 2 && upper.includes("NGÔN NGỮ") && !upper.includes("TƯ DUY")) {
    return "NGÔN NGỮ - VĂN HỌC (TƯ DUY ĐỊNH TÍNH)";
  }
  return upper;
}

function formatScoreSubjectLabel(part: PartView): string {
  const upper = part.title.trim().toUpperCase();
  if (part.partNo === 1 && upper.includes("TOÁN HỌC")) return "tư duy định lượng";
  if (part.partNo === 2 && upper.includes("NGÔN NGỮ")) return "tư duy định tính";
  if (part.partNo === 3 && upper.includes("KHOA HỌC")) return "khoa học hoặc tiếng Anh";
  return part.title.trim().toLowerCase();
}

function getWaitTargetMs(state: ExamState, waitTotalSeconds: number): number {
  if (state.nextPartAutoStartAt) {
    const skewMs = Date.now() - new Date(state.serverTime).getTime();
    return new Date(state.nextPartAutoStartAt).getTime() + skewMs;
  }
  return Date.now() + waitTotalSeconds * 1000;
}

/**
 * Man hinh cho truoc moi phan thi (1, 2, 3).
 * Dong ho lam bai chi bat dau tinh gio tren may chu khi goi startPart (bam BAT DAU hoac het gio cho).
 */
export function PartWaitingScreen({
  state,
  chosenPart3 = null,
}: {
  state: ExamState;
  chosenPart3?: Part3Option | null;
}) {
  const profile = useProfile();
  const startPart = useStartExamPart();

  const currentPart = useMemo(
    () => state.parts.find((p) => p.partNo === state.currentPart) ?? state.parts[0],
    [state.parts, state.currentPart],
  );

  const waitTotalSeconds = state.breakSeconds > 0 ? state.breakSeconds : 120;
  const part3Options = chosenPart3 ? [] : (state.part3Options ?? []);
  const needsPart3Choice = !chosenPart3 && part3Options.length > 0;
  const [selectedPart3, setSelectedPart3] = useState<string>(
    chosenPart3?.code ?? part3Options[0]?.code ?? "",
  );
  const resolvedPart3Code = chosenPart3?.code ?? (needsPart3Choice ? selectedPart3 : undefined);

  const [targetMs] = useState<number>(() => getWaitTargetMs(state, waitTotalSeconds));
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((targetMs - Date.now()) / 1000)),
  );
  const startedRef = useRef(false);

  const handleStart = useCallback(() => {
    if (startedRef.current || startPart.isPending) return;
    if (needsPart3Choice && !selectedPart3) {
      toast.error("Vui lòng chọn tổ hợp cho Phần 3.");
      return;
    }
    startedRef.current = true;
    startPart.mutate(
      {
        attemptId: state.attemptId,
        partNo: currentPart.partNo,
        part3Option: resolvedPart3Code,
      },
      {
        onError: (e) => {
          startedRef.current = false;
          toast.error(isApiError(e) ? e.message : "Không thể bắt đầu phần thi, vui lòng thử lại.");
        },
      },
    );
  }, [currentPart.partNo, needsPart3Choice, resolvedPart3Code, selectedPart3, startPart, state.attemptId]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setSecondsLeft(next);
    }, 250);
    return () => window.clearInterval(id);
  }, [targetMs]);

  useEffect(() => {
    if (secondsLeft === 0 && !needsPart3Choice && !startedRef.current) {
      handleStart();
    }
  }, [secondsLeft, needsPart3Choice, handleStart]);

  const ordinalText = ORDINAL_VI[currentPart.partNo] ?? String(currentPart.partNo);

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
            {state.blueprintName}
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

        {/* Noi dung cho can giua */}
        <section className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center font-[Georgia,'Times_New_Roman',Times,serif]">
          <p className="text-[14px] text-[#555555]">Bài thi bao gồm các phần:</p>

          <ul className="mt-2.5 space-y-1.5" aria-label="Các phần của bài thi">
            {state.parts.map((part) => (
              <li
                key={part.partNo}
                className={
                  part.status === "LOCKED"
                    ? "text-[15px] font-bold tracking-wide text-[#9ca3af] uppercase line-through"
                    : "text-[15px] font-bold tracking-wide text-[#1d399c] uppercase"
                }
              >
                {formatWaitPartTitle(part)}
              </li>
            ))}
          </ul>

          <p className="mt-3.5 text-[14px] font-bold text-[#111111]">
            Bạn phải làm tuần tự các phần thi ở trên và không thể quay lại phần thi đã làm trước đó.
          </p>

          {/* Hang 9 mui ten tien len */}
          <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="flex size-6 items-center justify-center rounded-[4px] border border-[#cce5c4] bg-[#ebf7e7] text-[#3a7d2c]"
              >
                <ChevronRight className="size-3.5" strokeWidth={2.5} />
              </span>
            ))}
          </div>

          <h1 className="mt-5 text-[23px] font-bold tracking-wide text-[#1f561c] uppercase sm:text-[26px]">
            {chosenPart3
              ? `${chosenPart3.code}: ${chosenPart3.label}`
              : formatWaitPartTitle(currentPart)}
          </h1>

          <div className="mt-2.5 space-y-1 text-[14px] text-[#333333]">
            <p>
              Thời gian hoàn thành phần thi thứ {ordinalText}: {currentPart.durationMinutes} phút
            </p>
            <p>Tổng điểm phần thi {formatScoreSubjectLabel(currentPart)}: 50 điểm</p>
          </div>

          {/* Banner thuong hieu */}
          <div className="mt-6 w-full max-w-[540px] rounded-[4px] border border-[#e5e7eb] bg-[#f1f3f5] px-6 py-7">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#195324] text-white">
              <GraduationCap className="size-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-[17px] font-bold tracking-wide text-[#1f561c] uppercase sm:text-[18px]">
              HSA PREP — HỆ THỐNG THI THỬ TRỰC TUYẾN
            </p>
            <p className="mt-1 text-[13px] text-[#555555]">
              Mô phỏng phòng thi chuẩn xác &amp; nghiêm túc
            </p>
          </div>

          {/* Dem nguoc bat dau */}
          <div className="mt-6 space-y-1 text-[14px] text-[#333333]">
            <p>
              Phần {currentPart.partNo} tự động bắt đầu sau {waitTotalSeconds} giây.
            </p>
            <p>Nếu đã sẵn sàng, bạn có thể bấm nút dưới đây để bắt đầu phần thi.</p>
          </div>

          <p
            className="mt-4 text-[24px] font-bold text-[#d9302c] tabular-nums"
            aria-live="off"
          >
            {secondsLeft}
          </p>

          {needsPart3Choice && (
            <div className="mt-4 w-full max-w-[420px] text-left font-sans">
              <label
                htmlFor="part3-option-select"
                className="mb-1.5 block text-center text-[13px] font-medium text-[#333333]"
              >
                Chọn tổ hợp Phần 3 trước khi bắt đầu:
              </label>
              <select
                id="part3-option-select"
                value={selectedPart3}
                onChange={(e) => setSelectedPart3(e.target.value)}
                className="h-10 w-full rounded-[4px] border border-[#c8cdd3] bg-white px-3 text-[14px] text-[#111111]"
              >
                {part3Options.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.code}: {opt.label} ({opt.questionCount} câu)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="mt-4">
            <button
              type="button"
              onClick={handleStart}
              disabled={startPart.isPending}
              className="h-[40px] min-w-[116px] cursor-pointer rounded-[4px] bg-[#2a6b23] px-7 text-[14px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#22581c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2a6b23] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {startPart.isPending ? "Đang bắt đầu…" : "BẮT ĐẦU"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
