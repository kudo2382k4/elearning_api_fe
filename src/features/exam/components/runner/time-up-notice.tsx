"use client";

import { Loader2 } from "lucide-react";

interface TimeUpNoticeProps {
  partNo: number;
  isLastPart: boolean;
}

/** Thong bao khi het thoi gian phan thi (C8a). */
export function TimeUpNotice({ partNo, isLastPart }: TimeUpNoticeProps) {
  return (
    <div
      role="status"
      aria-live="assertive"
      className="flex flex-1 items-center justify-center bg-white px-6 py-12 font-[Georgia,'Times_New_Roman',Times,serif]"
    >
      <div className="w-full max-w-lg rounded-[4px] border border-[#d0d5dd] bg-[#f8f9fa] px-8 py-8 text-center">
        <p className="text-[16px] font-bold text-[#111827]">
          Đã hết thời gian làm phần thi thứ {partNo}. Hệ thống đã ghi nhận bài làm của bạn.
        </p>
        <div className="mt-4 flex items-center justify-center gap-2 font-sans text-[14px] text-[#555555]">
          <Loader2 className="size-4 animate-spin text-[#1f561c]" aria-hidden />
          <span>
            {isLastPart
              ? "Đang tổng hợp kết quả bài thi…"
              : "Đang chuyển sang phần tiếp theo…"}
          </span>
        </div>
      </div>
    </div>
  );
}
