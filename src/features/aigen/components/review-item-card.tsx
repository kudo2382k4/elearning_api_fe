"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  FileText,
  GitCompare,
  LoaderCircle,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  TriangleAlert,
  Undo2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Chip, FormRow, SmallSelect, TextArea, TextInput } from "@/components/admin/admin-ui";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTY_META, OPTION_LABELS, TYPE_META } from "@/features/questionbank/config";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import type { Difficulty, QuestionType } from "@/features/questionbank/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { locateQuote } from "@/lib/utils/locate-quote";
import { useDocumentPages, useEditItem, useRegenerateItem, useReviewItem } from "../api";
import { REVIEW_META, canKeep, humanizeWarning, isActive, isApproved, needsAck } from "../config";
import type { GeneratedQuestionView, GenerationItem, ItemJob, JobSummary, UpdateItemRequest } from "../types";
import { AiTag, CheckPipeline, ItemStatusBadge, SourceQuote } from "./ai-ui";

const errorText = (e: unknown, fallback = "Thao tác không thành công, vui lòng thử lại.") =>
  isApiError(e) ? e.message : fallback;

/**
 * Mot cau AI sinh tren trang duyet: Giu / Sua / Sinh lai / Bo truoc khi luu vao ngan hang
 * (giong trang duyet ban nhap bai hoc ben Kien thuc).
 */
export function ReviewItemCard({
  item,
  job,
  itemJob,
  pageFrom,
  pageTo,
  passageText,
}: {
  item: GenerationItem;
  job: JobSummary;
  itemJob: ItemJob | undefined;
  pageFrom: number | null;
  pageTo: number | null;
  /** Doan ngu lieu chung cua chum (tach de). */
  passageText?: string | null;
}) {
  const review = useReviewItem(job.id);
  const [editing, setEditing] = React.useState(false);
  const [askAck, setAskAck] = React.useState(false);
  const [regen, setRegen] = React.useState(false);
  const [showSource, setShowSource] = React.useState(false);
  const [showOriginal, setShowOriginal] = React.useState(false);
  const q = item.question;
  const saved = item.questionId != null;
  const open = job.status === "DONE" && !saved;
  const regenerating = !!itemJob && isActive(itemJob.status);
  const discarded = item.reviewState === "DISCARDED";
  const approved = isApproved(item);
  const tone = item.status === "REJECTED_SOURCE" ? "orange" : item.status === "DUPLICATE" ? "slate" : "red";

  const setState = (state: "KEPT" | "DISCARDED" | "PENDING", ack = false) =>
    review.mutate(
      { itemId: item.id, state, acknowledgeWarnings: ack },
      { onSuccess: () => setAskAck(false), onError: (e) => toast.error(errorText(e)) },
    );

  return (
    <article
      aria-labelledby={`item-${item.id}`}
      className={cn(
        "relative rounded-xl border bg-white p-5",
        saved ? "border-blue-200" : approved ? "border-emerald-200" : "border-slate-200",
        discarded && "opacity-60",
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <Chip id={`item-${item.id}`} className="bg-slate-100 px-2 py-1 text-slate-700">
          Câu {item.itemNo}
        </Chip>
        <ItemStatusBadge item={item} />
        {saved ? (
          <Chip className="bg-blue-50 px-2 py-1 text-blue-700">
            <CircleCheck className="size-3.5" aria-hidden /> Đã vào ngân hàng
          </Chip>
        ) : (
          <Chip className={cn("px-2 py-1", (REVIEW_META[item.reviewState] ?? REVIEW_META.PENDING).className)}>
            {approved && <Check className="size-3.5" aria-hidden />}
            {(REVIEW_META[item.reviewState] ?? REVIEW_META.PENDING).label}
          </Chip>
        )}
        <CheckPipeline item={item} />
        {item.status === "ACCEPTED" && <AiTag />}
        <span className="flex-1" />
        {saved ? (
          <Link
            href={`/admin/cau-hoi/${item.questionId}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2563EB] hover:underline"
          >
            Mở câu #{item.questionId} <ArrowRight className="size-3.5" />
          </Link>
        ) : (
          open &&
          !editing && (
            <div className="flex flex-wrap items-center gap-1.5">
              {discarded ? (
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setState("PENDING")}>
                  <Undo2 /> Khôi phục
                </Button>
              ) : approved ? (
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setState("PENDING")}>
                  <RotateCcw /> Bỏ giữ
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="h-8 bg-emerald-600 hover:bg-emerald-700"
                  disabled={regenerating || review.isPending || !canKeep(item)}
                  title={canKeep(item) ? undefined : "Câu vi phạm quy tắc nội dung — hãy Sửa hoặc Sinh lại"}
                  onClick={() => (needsAck(item) ? setAskAck(true) : setState("KEPT"))}
                >
                  <Check /> Giữ
                </Button>
              )}
              {!discarded && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8"
                    disabled={regenerating || !q}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil /> Sửa
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 border-violet-200 text-[#7C3AED] hover:bg-violet-50"
                    disabled={regenerating}
                    onClick={() => setRegen(true)}
                  >
                    <Sparkles /> Sinh lại
                  </Button>
                  {!approved && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-slate-500"
                      disabled={regenerating}
                      onClick={() => setState("DISCARDED")}
                      aria-label={`Bỏ câu ${item.itemNo}`}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </>
              )}
            </div>
          )
        )}
      </header>

      {itemJob?.status === "FAILED" && !regenerating && (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
          Lần sinh lại gần nhất bị lỗi: {itemJob.error}
        </p>
      )}

      {item.status !== "ACCEPTED" && item.rejectReason && !discarded && (
        <div
          className={cn(
            "mt-3 flex items-start gap-2.5 rounded-lg px-4 py-3",
            tone === "orange" ? "bg-[#FFEDD5]/70" : tone === "slate" ? "bg-slate-100" : "bg-red-50",
          )}
        >
          <TriangleAlert
            className={cn(
              "mt-0.5 size-4 shrink-0",
              tone === "orange" ? "text-[#EA580C]" : tone === "slate" ? "text-slate-500" : "text-red-600",
            )}
            aria-hidden
          />
          <div className="text-[13px]">
            <p
              className={cn(
                "font-semibold",
                tone === "orange" ? "text-[#9A3412]" : tone === "slate" ? "text-slate-700" : "text-red-800",
              )}
            >
              Lý do hệ thống loại tự động
            </p>
            <p
              className={cn(
                tone === "orange" ? "text-[#C2410C]" : tone === "slate" ? "text-slate-600" : "text-red-700",
              )}
            >
              {item.rejectReason}
            </p>
            {open && (
              <p className="mt-1 text-xs text-slate-500">
                {item.status === "REJECTED_RULES"
                  ? "Câu thiếu dữ liệu bắt buộc: hãy Sửa hoặc Sinh lại."
                  : "Sửa lại câu, Sinh lại, hoặc Giữ nếu bạn thấy câu vẫn đúng."}
              </p>
            )}
          </div>
        </div>
      )}

      {editing && q ? (
        <ItemEditor
          item={item}
          job={job}
          onCancel={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      ) : q ? (
        <QuestionView
          question={q}
          item={item}
          passageText={passageText}
          onSource={item.sourcePage != null ? () => setShowSource(true) : undefined}
        />
      ) : (
        <p className="mt-3 text-[13px] text-slate-500">Dữ liệu câu hỏi không đọc được.</p>
      )}

      {item.originalQuestion && !editing && (
        <div className="mt-3">
          <button
            type="button"
            aria-expanded={showOriginal}
            onClick={() => setShowOriginal((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900"
          >
            <GitCompare className="size-4" aria-hidden />{" "}
            {showOriginal ? "Ẩn bản AI gốc" : "So với bản AI gốc"}
          </button>
          {showOriginal && (
            <div className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 text-[14px]">
              <p className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Bản AI sinh lần đầu
              </p>
              <QuestionBody q={item.originalQuestion} compact />
            </div>
          )}
        </div>
      )}

      {regenerating && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-white/80 backdrop-blur-[1px]"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin text-[#7C3AED]" aria-hidden />
          <p className="text-sm font-semibold text-[#7C3AED]">AI đang sinh lại câu này…</p>
        </div>
      )}

      <Dialog open={askAck} onOpenChange={setAskAck}>
        <DialogContent className="max-w-[480px] rounded-xl p-5">
          <DialogTitle className="text-lg">Giữ câu bị loại?</DialogTitle>
          <DialogDescription className="mt-1 text-[13.5px]">
            Hệ thống đã loại câu này: <b>{item.rejectReason}</b>. Nếu bạn đã kiểm tra và câu vẫn đúng, xác
            nhận để giữ. Câu vào ngân hàng sẽ kèm ghi chú “Admin giữ dù bị loại ở bước kiểm tra tự động”.
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAskAck(false)}>
              Xem lại
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={review.isPending}
              onClick={() => setState("KEPT", true)}
            >
              <Check /> Đã xem, vẫn giữ
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <RegenerateItemDialog open={regen} onOpenChange={setRegen} item={item} jobId={job.id} />
      {showSource && (
        <SourceDialog
          documentId={job.documentId}
          page={item.sourcePage!}
          quote={item.sourceQuote ?? ""}
          range={[pageFrom, pageTo]}
          onClose={() => setShowSource(false)}
        />
      )}
    </article>
  );
}

// ---------------- xem cau ----------------

function QuestionBody({ q, compact = false }: { q: GeneratedQuestionView; compact?: boolean }) {
  return (
    <>
      <div className={cn("leading-relaxed text-slate-900", compact ? "text-[14px]" : "text-[15px]")}>
        <Markdown>{q.stem}</Markdown>
      </div>
      {q.questionType === "MCQ_4" && q.options?.length ? (
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {q.options.map((o, i) => {
            const label = OPTION_LABELS[i] ?? String(i + 1);
            const correct = label === q.correctOption;
            return (
              <li
                key={label}
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-[14px]",
                  correct ? "border-[#86EFAC] bg-[#F0FDF4]" : "border-slate-200 bg-slate-50",
                )}
              >
                <span className={cn("font-semibold", correct ? "text-[#15803D]" : "text-slate-500")}>
                  {label}.
                </span>
                <span className="min-w-0 flex-1">
                  <Markdown inline>{o}</Markdown>
                </span>
                {correct && (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#16A34A]" aria-label="Đáp án đúng" />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        q.answerValue && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2 text-[14px]">
            <span className="text-slate-600">Đáp án:</span>
            <b className="text-[#15803D]">{q.answerValue}</b>
          </p>
        )
      )}
    </>
  );
}

function QuestionView({
  question: q,
  item,
  passageText,
  onSource,
}: {
  question: GeneratedQuestionView;
  item: GenerationItem;
  passageText?: string | null;
  onSource?: () => void;
}) {
  const index = useTopicIndex();
  const [open, setOpen] = React.useState(false);
  const type = q.questionType as QuestionType;
  const level = q.difficulty as Difficulty;
  const topic = q.topicId ? index.byId.get(q.topicId) : undefined;
  const key = q.questionType === "MCQ_4" ? q.correctOption : q.answerValue;
  const verifyOk =
    item.verifyAnswer != null && key != null && item.verifyAnswer.toUpperCase() === key.toUpperCase();
  return (
    <>
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-slate-600">
        <span className="rounded bg-slate-100 px-2 py-0.5">
          {[
            TYPE_META[type]?.short ?? q.questionType,
            DIFFICULTY_META[level]?.label ?? q.difficulty,
            topic?.name ?? (q.topicId ? `Chuyên đề #${q.topicId}` : null),
            q.grade ? `Lớp ${q.grade}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        {item.sourceNumber != null && (
          <span className="rounded bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
            Câu {item.sourceNumber} trên đề
          </span>
        )}
        {item.passageKey && (
          <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
            Chùm {item.passageKey}
          </span>
        )}
      </p>
      {item.passageKey && (
        <details className="mt-3 rounded-lg border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 text-[13.5px]">
          <summary className="cursor-pointer text-[12.5px] font-medium text-amber-900">
            Ngữ liệu chung của chùm {item.passageKey}
          </summary>
          {passageText ? (
            <div className="mt-2 text-slate-800">
              <Markdown>{passageText}</Markdown>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-red-700">
              AI chưa chép được đoạn ngữ liệu của chùm này — câu chùm sẽ không lưu được vào ngân hàng.
            </p>
          )}
        </details>
      )}
      <div className="mt-3">
        <QuestionBody q={q} />
      </div>
      {item.sourceQuote && (
        <div className="mt-4">
          <SourceQuote quote={item.sourceQuote} page={item.sourcePage} />
          {onSource && (
            <button
              type="button"
              onClick={onSource}
              className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[12px] text-slate-600 hover:bg-violet-100 hover:text-[#6D28D9]"
            >
              <FileText className="size-3.5" aria-hidden /> Đối chiếu trang {item.sourcePage}
            </button>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {item.verifyAnswer != null && (
          <Chip
            className={cn(
              "px-2.5 py-1.5 text-[12.5px]",
              verifyOk ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700",
            )}
          >
            {verifyOk ? (
              <CircleCheck className="size-3.5" aria-hidden />
            ) : (
              <XCircle className="size-3.5" aria-hidden />
            )}
            {verifyOk
              ? `Giải lại độc lập: ${item.verifyAnswer} ✓ khớp`
              : `Giải lại độc lập ra ${item.verifyAnswer}, đáp án đang ghi ${key ?? "—"}`}
          </Chip>
        )}
        {item.warnings.map((w) => (
          <Chip
            key={w}
            className="max-w-full bg-[#FEF9C3] px-2.5 py-1.5 text-[12.5px] whitespace-normal text-[#A16207]"
          >
            <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> {humanizeWarning(w)}
          </Chip>
        ))}
      </div>
      {(q.solution || (q.distractorNotes && q.distractorNotes.length > 0)) && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1 text-[13px] font-medium text-slate-600 hover:text-slate-900"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
            {open ? "Ẩn lời giải" : "Xem lời giải"}
          </button>
          {open && (
            <div className="mt-2 space-y-3 text-[14px] text-slate-700">
              {q.solution && (
                <div className="rounded-lg bg-slate-50 px-4 py-3">
                  <Markdown>{q.solution}</Markdown>
                </div>
              )}
              {q.distractorNotes && q.distractorNotes.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Ghi chú phương án nhiễu
                  </p>
                  <ul className="list-disc space-y-0.5 pl-5 text-[13px]">
                    {q.distractorNotes.map((n) => (
                      <li key={n}>
                        <Markdown inline>{n}</Markdown>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}

// ---------------- sua cau ----------------

function ItemEditor({
  item,
  job,
  onCancel,
  onSaved,
}: {
  item: GenerationItem;
  job: JobSummary;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const index = useTopicIndex();
  const edit = useEditItem(job.id);
  const q = item.question!;
  const [form, setForm] = React.useState<UpdateItemRequest>(() => ({
    questionType: q.questionType === "FILL_IN" ? "FILL_IN" : "MCQ_4",
    difficulty: q.difficulty,
    topicId: q.topicId ?? job.topicIds[0],
    stem: q.stem,
    options: q.options?.length === 4 ? [...q.options] : ["", "", "", ""],
    correctOption: q.correctOption || "A",
    answerValue: q.answerValue || "",
    solution: q.solution ?? "",
    sourcePage: item.sourcePage,
    sourceQuote: item.sourceQuote ?? "",
  }));
  const [error, setError] = React.useState<string | null>(null);
  const set = (patch: Partial<UpdateItemRequest>) => setForm((f) => ({ ...f, ...patch }));
  const mcq = form.questionType === "MCQ_4";
  const id = `edit-${item.id}`;

  const submit = () => {
    setError(null);
    if (!form.stem.trim()) return setError("Đề bài không được để trống");
    if (mcq && form.options.some((o) => !o.trim())) return setError("Cần đủ 4 phương án");
    if (!mcq && !form.answerValue?.trim()) return setError("Câu điền cần đáp án là một số");
    edit.mutate(
      {
        itemId: item.id,
        body: {
          ...form,
          options: mcq ? form.options : [],
          correctOption: mcq ? form.correctOption : null,
          answerValue: mcq ? null : form.answerValue,
        },
      },
      {
        onSuccess: () => (toast.success(`Đã lưu câu ${item.itemNo} — câu được tính là đã duyệt`), onSaved()),
        onError: (e) => setError(errorText(e)),
      },
    );
  };

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
      <div className="grid grid-cols-3 gap-3">
        <FormRow id={`${id}-type`} label="Loại câu">
          <SmallSelect
            id={`${id}-type`}
            value={form.questionType}
            onChange={(e) => set({ questionType: e.target.value as "MCQ_4" | "FILL_IN" })}
          >
            <option value="MCQ_4">Trắc nghiệm 4 phương án</option>
            <option value="FILL_IN">Điền đáp án (số)</option>
          </SmallSelect>
        </FormRow>
        <FormRow id={`${id}-level`} label="Mức độ">
          <SmallSelect
            id={`${id}-level`}
            value={form.difficulty}
            onChange={(e) => set({ difficulty: e.target.value })}
          >
            {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_META[d].label}
              </option>
            ))}
          </SmallSelect>
        </FormRow>
        <FormRow id={`${id}-topic`} label="Chuyên đề">
          <SmallSelect
            id={`${id}-topic`}
            value={form.topicId}
            onChange={(e) => set({ topicId: Number(e.target.value) })}
          >
            {job.topicIds.map((t) => (
              <option key={t} value={t}>
                {index.byId.get(t)?.name ?? `Chuyên đề #${t}`}
              </option>
            ))}
          </SmallSelect>
        </FormRow>
      </div>
      <FormRow id={`${id}-stem`} label="Đề bài" required>
        <MarkdownEditor
          id={`${id}-stem`}
          value={form.stem}
          onChange={(v) => set({ stem: v })}
          preview="below"
          minRows={3}
        />
      </FormRow>
      {mcq ? (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-[13px] font-medium text-slate-700">
            Phương án <span className="font-normal text-slate-500">(chọn đáp án đúng)</span>
          </legend>
          {form.options.map((o, i) => {
            const label = OPTION_LABELS[i];
            return (
              <div key={label} className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <input
                    type="radio"
                    name={`${id}-correct`}
                    checked={form.correctOption === label}
                    onChange={() => set({ correctOption: label })}
                    aria-label={`Đáp án đúng là ${label}`}
                  />
                  {label}.
                </label>
                <TextInput
                  aria-label={`Phương án ${label}`}
                  className="flex-1"
                  value={o}
                  onChange={(e) =>
                    set({ options: form.options.map((x, k) => (k === i ? e.target.value : x)) })
                  }
                />
              </div>
            );
          })}
        </fieldset>
      ) : (
        <FormRow id={`${id}-answer`} label="Đáp án (một số: nguyên, thập phân hoặc phân số)" required>
          <TextInput
            id={`${id}-answer`}
            className="w-48"
            value={form.answerValue ?? ""}
            maxLength={50}
            onChange={(e) => set({ answerValue: e.target.value })}
          />
        </FormRow>
      )}
      <FormRow id={`${id}-solution`} label="Lời giải">
        <MarkdownEditor
          id={`${id}-solution`}
          value={form.solution}
          onChange={(v) => set({ solution: v })}
          preview="below"
          minRows={3}
        />
      </FormRow>
      <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3">
        <FormRow id={`${id}-page`} label="Trang nguồn">
          <TextInput
            id={`${id}-page`}
            inputMode="numeric"
            value={form.sourcePage ?? ""}
            onChange={(e) => set({ sourcePage: Number(e.target.value.replace(/\D/g, "")) || null })}
          />
        </FormRow>
        <FormRow id={`${id}-quote`} label="Đoạn trích nguồn (nguyên văn)">
          <TextArea
            id={`${id}-quote`}
            rows={2}
            maxLength={2000}
            value={form.sourceQuote}
            onChange={(e) => set({ sourceQuote: e.target.value })}
          />
        </FormRow>
      </div>
      <p className="text-xs text-slate-500">
        Câu sửa xong được kiểm tra lại quy tắc nội dung, trích nguồn và trùng lặp; đáp án không được giải lại
        tự động — hãy kiểm tra kỹ.
      </p>
      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" className="h-9" onClick={onCancel} disabled={edit.isPending}>
          Hủy
        </Button>
        <Button size="sm" className="h-9" onClick={submit} disabled={edit.isPending}>
          {edit.isPending ? "Đang lưu…" : "Lưu câu"}
        </Button>
      </div>
    </div>
  );
}

// ---------------- sinh lai ----------------

function RegenerateItemDialog({
  open,
  onOpenChange,
  item,
  jobId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item: GenerationItem;
  jobId: number;
}) {
  const regenerate = useRegenerateItem(jobId);
  const [note, setNote] = React.useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => (!v && setNote(""), onOpenChange(v))}>
      <DialogContent className="max-w-[480px] rounded-xl p-5">
        <DialogTitle className="flex items-center gap-2 text-lg text-[#7C3AED]">
          <Sparkles className="size-5" aria-hidden /> Sinh lại câu {item.itemNo}
        </DialogTitle>
        <DialogDescription className="mt-1 text-[13.5px]">
          AI soạn một câu thay thế từ cùng tài liệu, có xét lý do bị loại và cảnh báo của câu cũ, rồi chạy lại
          5 lớp kiểm tra. Bản AI gốc vẫn được giữ để so sánh. Tốn khoảng $0.02–0.05.
        </DialogDescription>
        <FormRow id={`regen-${item.id}`} label="Yêu cầu thêm (không bắt buộc)" className="mt-4">
          <TextArea
            id={`regen-${item.id}`}
            rows={3}
            maxLength={500}
            placeholder="Ví dụ: đổi số liệu; phương án nhiễu sát hơn; giữ mức Vận dụng"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </FormRow>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            className="bg-[#7C3AED] hover:bg-[#6D28D9]"
            disabled={regenerate.isPending}
            onClick={() =>
              regenerate.mutate(
                { itemId: item.id, note },
                {
                  onSuccess: () => (
                    onOpenChange(false),
                    setNote(""),
                    toast.success("Đã xếp hàng sinh lại câu")
                  ),
                  onError: (e) => toast.error(errorText(e)),
                },
              )
            }
          >
            <Sparkles /> {regenerate.isPending ? "Đang xếp hàng…" : "Sinh lại"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- doi chieu nguon ----------------

function SourceDialog({
  documentId,
  page,
  quote,
  range,
  onClose,
}: {
  documentId: number | null;
  page: number;
  quote: string;
  range: [number | null, number | null];
  onClose: () => void;
}) {
  const from = Math.max(range[0] ?? 1, page - 1);
  const to = Math.min(range[1] ?? page + 1, page + 1);
  const pages = useDocumentPages(documentId, from, to);
  const markRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    markRef.current?.scrollIntoView({ block: "center" });
  }, [pages.data]);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex h-[85dvh] max-w-[760px] flex-col overflow-hidden rounded-xl p-0">
        <DialogTitle className="shrink-0 border-b px-5 py-3 pr-14 text-lg">
          Đối chiếu nguồn — trang {page}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Nội dung các trang tài liệu quanh trang nguồn, đoạn trích được tô vàng
        </DialogDescription>
        <div className="shrink-0 border-b bg-[#F5F3FF] px-5 py-2.5 text-[13px] text-slate-700">
          <span className="font-semibold text-[#7C3AED]">Đoạn trích ghi trong câu: </span>“{quote || "—"}”
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5" tabIndex={0}>
          {pages.isPending ? (
            <Skeleton className="h-60" />
          ) : !pages.data?.length ? (
            <p className="text-sm text-slate-500">
              Tài liệu là ảnh / bản scan — không có chữ để đối chiếu, hãy xem bản gốc.
            </p>
          ) : (
            pages.data.map((p) => {
              const hit = p.pageNo === page ? locateQuote(p.text, quote) : null;
              return (
                <section
                  key={p.pageNo}
                  className={cn(
                    "rounded-lg border p-3",
                    p.pageNo === page ? "border-violet-300 ring-2 ring-violet-100" : "border-slate-200",
                  )}
                >
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-slate-500 uppercase">
                    <FileText className="size-3.5" aria-hidden /> Trang {p.pageNo}
                  </h3>
                  <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-slate-800">
                    {hit ? (
                      <>
                        {p.text.slice(0, hit[0])}
                        <mark ref={markRef} className="rounded bg-yellow-200 px-0.5">
                          {p.text.slice(hit[0], hit[1])}
                        </mark>
                        {p.text.slice(hit[1])}
                      </>
                    ) : (
                      p.text || <span className="text-slate-400 italic">(trang không có chữ)</span>
                    )}
                  </p>
                  {p.pageNo === page && !hit && quote && (
                    <p className="mt-2 text-[12px] text-red-600">
                      Không tìm thấy nguyên văn đoạn trích trên trang này.
                    </p>
                  )}
                </section>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
