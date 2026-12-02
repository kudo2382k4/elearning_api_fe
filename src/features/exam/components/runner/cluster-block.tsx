"use client";

import { Markdown } from "@/components/common/markdown";
import type { ExamCurrentPassage, ExamCurrentQuestion } from "../../types";
import { SingleQuestion } from "./single-question";

export interface AnswerDraft {
  chosen: string | null;
  filled: string;
  flagged: boolean;
  timeMs: number;
}

interface ClusterBlockProps {
  passage: ExamCurrentPassage;
  questions: ExamCurrentQuestion[];
  drafts: Record<number, AnswerDraft>;
  disabled?: boolean;
  onSelectOption: (questionId: number, label: string | null) => void;
  onChangeFill: (questionId: number, value: string) => void;
  onToggleFlag: (questionId: number) => void;
  onFocusQuestion: (questionId: number) => void;
}

/**
 * Khoi cau hoi chum: chia 2 cot (ngu lieu tim nhat ben trai giu co dinh khi cuon, cau hoi ben phai).
 */
export function ClusterBlock({
  passage,
  questions,
  drafts,
  disabled = false,
  onSelectOption,
  onChangeFill,
  onToggleFlag,
  onFocusQuestion,
}: ClusterBlockProps) {
  const fromNo = questions[0]?.number ?? passage.numberFrom;
  const toNo = questions[questions.length - 1]?.number ?? passage.numberTo;

  return (
    <section
      aria-label={`Nhóm câu hỏi ${fromNo} đến ${toNo}`}
      className="grid grid-cols-1 border-b border-[#d6d6d6] lg:grid-cols-2"
    >
      {/* Cot trai: Ngu lieu */}
      <div className="border-b border-[#d6d6d6] bg-[#e8ebf7] p-5 font-[Georgia,'Times_New_Roman',Times,serif] lg:sticky lg:top-0 lg:max-h-[calc(100dvh-185px)] lg:overflow-y-auto lg:border-r lg:border-b-0">
        <p className="text-[13px] text-[#555555] italic">
          Câu {fromNo} - {toNo}:
        </p>
        <p className="mt-1.5 text-[15px] font-bold text-[#111827] italic">
          Đọc đoạn trích dưới đây và trả lời {questions.length} câu hỏi tiếp theo.
        </p>
        {passage.title && (
          <p className="mt-3 text-[14px] font-semibold text-[#1f2937]">{passage.title}</p>
        )}
        <div className="mt-3 text-[15px] leading-[1.7] text-[#222222] italic [&_.markdown]:text-[15px] [&_.markdown]:leading-[1.7] [&_.markdown]:text-[#222222]">
          <Markdown>{passage.content}</Markdown>
        </div>
      </div>

      {/* Cot phai: Danh sach cau hoi trong chum */}
      <div className="space-y-4 bg-white p-4 sm:p-5">
        {questions.map((q) => {
          const d = drafts[q.questionId];
          return (
            <SingleQuestion
              key={q.questionId}
              question={q}
              chosen={d?.chosen ?? null}
              filled={d?.filled ?? ""}
              flagged={d?.flagged ?? false}
              card
              disabled={disabled}
              onSelectOption={onSelectOption}
              onChangeFill={onChangeFill}
              onToggleFlag={onToggleFlag}
              onFocusQuestion={onFocusQuestion}
            />
          );
        })}
      </div>
    </section>
  );
}
