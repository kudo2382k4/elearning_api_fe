"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown, FileText } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { cn } from "@/lib/utils/cn";
import { usePassage } from "../../api";
import type { OptionLabel, QuestionType } from "../../types";

export interface ContentLike {
  stem: string;
  options: { label: OptionLabel; content: string }[] | null;
  correctOption: OptionLabel | null;
  answerValue: string | null;
  solution: string | null;
}

/** Noi dung cau hoi nhu admin can xem: phuong an dung vien xanh + ✓, dap an dien, loi giai. */
export function QuestionContentView({
  type,
  content,
  passageId,
  clusterOrder,
  showSolution = true,
  className,
}: {
  type: QuestionType;
  content: ContentLike;
  passageId?: number | null;
  clusterOrder?: number | null;
  showSolution?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("space-y-4 text-sm", className)}>
      {passageId ? <PassageBlock passageId={passageId} clusterOrder={clusterOrder ?? null} /> : null}
      <div className="text-[15px] leading-relaxed text-slate-900">
        <Markdown>{content.stem || "_(chưa có đề bài)_"}</Markdown>
      </div>
      {type === "MCQ_4" ? (
        <ul className="space-y-2" aria-label="Phương án">
          {(content.options ?? []).map((o) => {
            const correct = o.label === content.correctOption;
            return (
              <li
                key={o.label}
                className={cn(
                  "flex items-start gap-3 rounded-md border px-3 py-2",
                  correct ? "border-[#16A34A] bg-[#F0FDF4]" : "border-slate-200",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    correct ? "bg-[#16A34A] text-white" : "bg-slate-100 text-slate-700",
                  )}
                >
                  {o.label}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <Markdown inline>{o.content || "—"}</Markdown>
                </div>
                {correct && (
                  <span className="flex items-center gap-1 pt-0.5 text-xs font-semibold text-[#16A34A]">
                    <Check className="size-4" aria-hidden /> Đáp án đúng
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex items-center gap-2 rounded-md border border-[#16A34A] bg-[#F0FDF4] px-3 py-2">
          <span className="text-[13px] text-slate-600">Đáp án điền:</span>
          <span className="font-mono text-[15px] font-semibold text-[#15803D]">
            {content.answerValue || "—"}
          </span>
        </div>
      )}
      {showSolution && (
        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
          <p className="mb-1 text-[12px] font-semibold tracking-wide text-slate-500 uppercase">
            Lời giải chi tiết
          </p>
          {content.solution?.trim() ? (
            <Markdown>{content.solution}</Markdown>
          ) : (
            <p className="text-[13px] text-slate-400 italic">Chưa có lời giải</p>
          )}
        </div>
      )}
    </div>
  );
}

export function PassageBlock({
  passageId,
  clusterOrder,
  defaultOpen = false,
}: {
  passageId: number;
  clusterOrder: number | null;
  defaultOpen?: boolean;
}) {
  const passage = usePassage(passageId);
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="rounded-md border border-indigo-200 bg-indigo-50/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px]"
      >
        <FileText className="size-4 text-indigo-600" aria-hidden />
        <span className="font-semibold text-indigo-900">
          Ngữ liệu #{passageId}
          {clusterOrder ? ` · câu ${clusterOrder} trong chùm` : ""}
        </span>
        <span className="min-w-0 flex-1 truncate text-slate-600">{passage.data?.title ?? ""}</span>
        <ChevronDown
          className={cn("size-4 text-slate-500 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div className="max-h-72 overflow-y-auto border-t border-indigo-200 bg-white px-3 py-2.5 text-sm">
          {passage.isPending ? (
            <p className="text-slate-400">Đang tải ngữ liệu…</p>
          ) : passage.data ? (
            <>
              <Markdown>{passage.data.content}</Markdown>
              <Link
                href={`/admin/ngu-lieu/${passageId}`}
                className="text-primary mt-2 inline-block text-[13px] hover:underline"
              >
                Mở trang ngữ liệu →
              </Link>
            </>
          ) : (
            <p className="text-red-600">Không tải được ngữ liệu.</p>
          )}
        </div>
      )}
    </div>
  );
}
