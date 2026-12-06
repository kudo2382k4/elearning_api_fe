"use client";

import { memo } from "react";
import { Star } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { cn } from "@/lib/utils/cn";
import type { ExamCurrentQuestion } from "../../types";

const INVALID_FILL_RE = /[^0-9.,/\-\s]/;

interface SingleQuestionProps {
  question: ExamCurrentQuestion;
  chosen: string | null;
  filled: string;
  flagged: boolean;
  card?: boolean;
  disabled?: boolean;
  onSelectOption: (questionId: number, label: string | null) => void;
  onChangeFill: (questionId: number, value: string) => void;
  onToggleFlag: (questionId: number) => void;
  onFocusQuestion: (questionId: number) => void;
}

export const SingleQuestion = memo(function SingleQuestion({
  question,
  chosen,
  filled,
  flagged,
  card = false,
  disabled = false,
  onSelectOption,
  onChangeFill,
  onToggleFlag,
  onFocusQuestion,
}: SingleQuestionProps) {
  const hasInvalidFill = question.type === "FILL_IN" && filled.length > 0 && INVALID_FILL_RE.test(filled);

  return (
    <article
      id={`cau-${question.number}`}
      data-question-id={question.questionId}
      onMouseDown={() => onFocusQuestion(question.questionId)}
      className={cn(
        "scroll-mt-3 font-[Georgia,'Times_New_Roman',Times,serif]",
        card
          ? "rounded-[4px] border border-[#d9deea] bg-white p-4"
          : "border-b border-[#e5e7eb] px-5 py-4 sm:px-8",
      )}
    >
      {/* Nhan "Cau N." + de bai */}
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 rounded-[2px] bg-[#1f561c] px-2 py-0.5 font-sans text-[12px] font-bold text-white">
          Câu {question.number}.
        </span>
        <div
          id={`q-stem-${question.questionId}`}
          className="min-w-0 flex-1 text-[15px] leading-[1.6] text-[#111827] [&_.markdown]:text-[15px] [&_.markdown]:leading-[1.6] [&_.markdown]:text-[#111827]"
        >
          <Markdown>{question.stem}</Markdown>
        </div>
      </div>

      {/* Phuong an hoac o dien */}
      {question.type === "MCQ_4" && question.options ? (
        <div
          role="radiogroup"
          aria-labelledby={`q-stem-${question.questionId}`}
          className="mt-3 space-y-1.5 pl-0 sm:pl-6"
        >
          {question.options.map((opt) => {
            const selected = chosen === opt.label;
            return (
              <button
                key={opt.label}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => {
                  onFocusQuestion(question.questionId);
                  if (!selected) onSelectOption(question.questionId, opt.label);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-2.5 rounded-[4px] px-3 py-2 text-left text-[15px] leading-[1.55] transition-colors disabled:cursor-not-allowed",
                  selected
                    ? "border border-[#b7dfb9] bg-[#e4f3e5] text-[#14532d]"
                    : "border border-transparent text-[#222222] hover:bg-[#f5f5f5]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-[#1f6b29] bg-white"
                      : "border-[#9ca3af] bg-white",
                  )}
                >
                  {selected && <span className="size-2 rounded-full bg-[#1f6b29]" />}
                </span>
                <span className="shrink-0 font-bold">({opt.label})</span>
                <span className="min-w-0 flex-1 [&_.markdown]:text-[15px] [&_.markdown]:leading-[1.55] [&_.markdown]:text-inherit">
                  <Markdown inline>{opt.content}</Markdown>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-3.5 pl-0 sm:pl-6">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor={`fill-${question.questionId}`}
              className="text-[14px] font-semibold text-[#222222]"
            >
              Đáp án:
            </label>
            <input
              id={`fill-${question.questionId}`}
              type="text"
              inputMode="decimal"
              maxLength={20}
              disabled={disabled}
              value={filled}
              onFocus={() => onFocusQuestion(question.questionId)}
              onChange={(e) => onChangeFill(question.questionId, e.target.value)}
              placeholder="Nhập đáp án"
              className={cn(
                "h-8 w-[180px] rounded-[3px] border bg-white px-2.5 font-sans text-[14px] text-[#111111] outline-none focus:ring-2",
                hasInvalidFill
                  ? "border-[#d97706] focus:border-[#d97706] focus:ring-[#fde68a]"
                  : "border-[#bdbdbd] focus:border-[#3b73e0] focus:ring-[#dbeafe]",
              )}
            />
            <span className="font-sans text-[12px] text-[#666666]">
              Nhập số nguyên, số thập phân hoặc phân số tối giản (vd: 12; -3; 0,5; 3/4). Không nhập đơn vị.
            </span>
          </div>
          {hasInvalidFill && (
            <p className="mt-1.5 font-sans text-[12px] text-[#b45309]">
              Chỉ nhập số, dấu phẩy/chấm, dấu &apos;/&apos; và dấu &apos;-&apos;.
            </p>
          )}
        </div>
      )}

      {/* Chan cau: xoa lua chon (neu da chon) + danh dau xem lai */}
      <div className="mt-2 flex items-center justify-end gap-4 font-sans text-[12px]">
        {question.type === "MCQ_4" && chosen != null && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelectOption(question.questionId, null)}
            className="cursor-pointer text-[#6b7280] underline-offset-2 hover:text-[#111827] hover:underline"
          >
            Xóa lựa chọn
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToggleFlag(question.questionId)}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 transition-colors",
            flagged ? "font-semibold text-[#d97706]" : "text-[#6b7280] hover:text-[#111827]",
          )}
        >
          <Star
            className={cn("size-3.5", flagged && "fill-[#f59e0b] text-[#d97706]")}
            aria-hidden="true"
          />
          {flagged ? "Đã đánh dấu xem lại" : "Đánh dấu xem lại"}
        </button>
      </div>
    </article>
  );
});
