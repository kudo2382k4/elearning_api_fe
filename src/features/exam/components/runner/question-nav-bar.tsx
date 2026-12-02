"use client";

import { memo } from "react";
import { cn } from "@/lib/utils/cn";

export interface NavQuestionItem {
  questionId: number;
  number: number;
  answered: boolean;
  flagged: boolean;
}

interface QuestionNavBarProps {
  partNo: number;
  items: NavQuestionItem[];
  activeQuestionId: number | null;
  onJump: (questionId: number, number: number) => void;
}

export const QuestionNavBar = memo(function QuestionNavBar({
  partNo,
  items,
  activeQuestionId,
  onJump,
}: QuestionNavBarProps) {
  const firstNo = items[0]?.number ?? 1;
  const lastNo = items[items.length - 1]?.number ?? firstNo;

  return (
    <nav
      aria-label={`Bảng câu hỏi Phần ${partNo}`}
      className="shrink-0 border-b border-[#d6d6d6] bg-[#f8f9fa] px-4 py-2 sm:px-6"
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#555555]">
        <span className="font-medium">
          Bảng câu hỏi Phần {partNo} ({firstNo} → {lastNo}):
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-[2px] bg-[#1f6b29]" aria-hidden />
            Đã làm
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-[2px] bg-[#8a8a8a]" aria-hidden />
            Chưa làm
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block size-2.5 rounded-[2px] border-2 border-[#f08c00] bg-white"
              aria-hidden
            />
            Đánh dấu
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block size-2.5 rounded-[2px] border-2 border-[#111111] bg-white"
              aria-hidden
            />
            Đang chọn
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const isActive = item.questionId === activeQuestionId;
          return (
            <button
              key={item.questionId}
              type="button"
              onClick={() => onJump(item.questionId, item.number)}
              aria-label={`Câu ${item.number}${item.answered ? ", đã làm" : ", chưa làm"}${item.flagged ? ", đã đánh dấu" : ""}`}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "h-[22px] min-w-[30px] cursor-pointer rounded-[3px] px-1.5 text-[11px] font-bold text-white tabular-nums transition-transform",
                item.answered ? "bg-[#1f6b29] hover:bg-[#195721]" : "bg-[#8a8a8a] hover:bg-[#737373]",
                item.flagged && "ring-2 ring-[#f08c00] ring-offset-1",
                isActive && "outline-2 outline-offset-1 outline-[#111111]",
              )}
            >
              {item.number}
            </button>
          );
        })}
      </div>
    </nav>
  );
});
