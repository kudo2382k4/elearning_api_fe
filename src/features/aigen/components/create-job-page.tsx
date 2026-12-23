"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Popover } from "radix-ui";
import {
  Check,
  ChevronDown,
  ChevronsUpDown,
  CircleAlert,
  Info,
  Plus,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, FormRow, SmallSelect, TextArea, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSubjectLookup } from "@/features/content/api/admin";
import { DIFFICULTIES, DIFFICULTY_META, GRADES } from "@/features/questionbank/config";
import { TopicPicker } from "@/features/questionbank/components/admin/topic-picker";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import type { Difficulty, QuestionType } from "@/features/questionbank/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useCreateJob, useDocument, useDocuments, useEstimate } from "../api";
import { LIMITS, MODE_META, formatUsd, isPdf } from "../config";
import { createJobSchema, toCreateJobRequest, type CreateJobForm } from "../schemas";
import { AiErrorCode, type CreateJobRequest, type GenerationMode, type SourceDocument } from "../types";
import { BudgetBar, CheckLegend, CheckPipeline, DocIcon, TextLayerChip } from "./ai-ui";
import { UploadDocumentDialog } from "./upload-document-dialog";

type FieldErrors = Partial<Record<keyof CreateJobForm | "form", string>>;

const initialForm = (documentId: number | null): CreateJobForm => ({
  documentId: documentId ?? 0,
  mode: "FROM_DOCUMENT",
  topicIds: [],
  questionType: null,
  difficulty: null,
  grade: 12,
  count: 10,
  pageMode: "all",
  pageFrom: null,
  pageTo: null,
  note: "",
  docPages: 0,
  docIsPdf: false,
});

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** C9 — Tao yeu cau sinh cau hoi: form trai, uoc tinh chi phi dinh ben phai. */
export function CreateJobPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const preset = Number(sp.get("documentId")) || null;
  const [form, setForm] = React.useState<CreateJobForm>(() => initialForm(preset));
  const [touched, setTouched] = React.useState(false);
  const [serverErrors, setServerErrors] = React.useState<FieldErrors>({});
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [checksOpen, setChecksOpen] = React.useState(true);
  const docQuery = useDocument(form.documentId || null);
  const doc = docQuery.data;
  const index = useTopicIndex();
  const { byId: subjectById, subjects } = useSubjectLookup();
  const create = useCreateJob();
  // De thi tong hop (tai lieu khong gan mon): admin chon mon cho yeu cau nay.
  const [mixedSubject, setMixedSubject] = React.useState<number | "">("");
  const mixedDoc = !!doc && doc.subjectId == null;
  const topicSubject = doc ? (doc.subjectId ?? (mixedSubject || null)) : null;

  const set = <K extends keyof CreateJobForm>(k: K, v: CreateJobForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setServerErrors((e) => ({ ...e, [k]: undefined, form: undefined }));
  };

  // Dong bo thong tin tai lieu vao form (de kiem tra khoang trang); doi tai lieu khac mon -> bo chuyen de.
  // Dieu chinh state ngay khi render (khong dung effect) theo khuyen nghi cua React.
  const docKey = doc ? `${doc.id}:${doc.pageCount}:${doc.mimeType}` : "";
  const [syncedDoc, setSyncedDoc] = React.useState("");
  if (doc && docKey !== syncedDoc) {
    setSyncedDoc(docKey);
    const mustRange = isPdf(doc.mimeType) && doc.pageCount > LIMITS.maxPagesPerJob;
    if (doc.subjectId == null) {
      const first = form.topicIds.map((t) => index.byId.get(t)?.subject.id).find((x) => x != null);
      setMixedSubject(first ?? "");
    }
    setForm((f) => ({
      ...f,
      docPages: doc.pageCount,
      docIsPdf: isPdf(doc.mimeType),
      topicIds: f.topicIds.filter((t) => {
        const subject = index.byId.get(t)?.subject.id;
        return subject == null || doc.subjectId == null || subject === doc.subjectId;
      }),
      pageMode: mustRange ? "range" : f.pageMode,
      pageFrom: mustRange && f.pageFrom == null ? 1 : f.pageFrom,
      pageTo: mustRange && f.pageTo == null ? LIMITS.maxPagesPerJob : f.pageTo,
    }));
  }

  const parsed = createJobSchema.safeParse(form);
  const clientErrors: FieldErrors = {};
  if (!parsed.success)
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof CreateJobForm;
      clientErrors[k] ??= issue.message;
    }
  const errors: FieldErrors = { ...(touched ? clientErrors : {}), ...serverErrors };
  // Loi khoang trang hien ngay khi go (khong doi bam Tao)
  if (
    !touched &&
    form.pageMode === "range" &&
    clientErrors.pageFrom &&
    form.pageFrom != null &&
    form.pageTo != null
  )
    errors.pageFrom = clientErrors.pageFrom;
  if (!touched && clientErrors.pageMode) errors.pageMode = clientErrors.pageMode;

  const request: CreateJobRequest | null = parsed.success && doc ? toCreateJobRequest(parsed.data) : null;
  const debounced = useDebounced(request ? JSON.stringify(request) : null, 500);
  const estimate = useEstimate(debounced ? (JSON.parse(debounced) as CreateJobRequest) : null);
  const estErr = estimate.error;
  const disabled = isApiError(estErr) && estErr.code === AiErrorCode.DISABLED;
  const overBudget = estimate.data ? !estimate.data.withinBudget : false;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!parsed.success || !doc) {
      if (!doc) setServerErrors((s) => ({ ...s, documentId: "Chọn tài liệu nguồn" }));
      return;
    }
    create.mutate(toCreateJobRequest(parsed.data), {
      onSuccess: (d) => {
        toast.success("Đã xếp hàng yêu cầu sinh câu hỏi");
        router.push(`/admin/ai/yeu-cau/${d.job.id}`);
      },
      onError: (err) => {
        if (!isApiError(err)) return setServerErrors({ form: "Không tạo được yêu cầu, vui lòng thử lại." });
        if (err.code === AiErrorCode.RATE_LIMITED) toast.warning(err.message);
        else if (err.code === AiErrorCode.DOCUMENT_NOT_FOUND) setServerErrors({ documentId: err.message });
        else if (err.code === AiErrorCode.JOB_REQUEST_INVALID) {
          const m = err.message.toLowerCase();
          setServerErrors(
            m.includes("trang")
              ? { pageFrom: err.message }
              : m.includes("chuyên đề")
                ? { topicIds: err.message }
                : { form: err.message },
          );
        } else setServerErrors({ form: err.message });
      },
    });
  };

  const subjectName = topicSubject ? subjectById.get(topicSubject)?.name : undefined;
  const split = form.mode === "SPLIT_EXAM";

  return (
    <>
      <AdminPageHeader
        crumbs={[
          { label: "AI sinh đề", href: "/admin/ai/yeu-cau" },
          { label: "Yêu cầu sinh", href: "/admin/ai/yeu-cau" },
          { label: "Tạo yêu cầu" },
        ]}
        title={
          <span className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#F5F3FF] text-[#7C3AED]">
              <Sparkles className="size-5" aria-hidden />
            </span>
            Tạo yêu cầu sinh câu hỏi
          </span>
        }
      />

      {disabled && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-[13px] text-slate-700"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Tính năng AI chưa được bật trên máy chủ (chưa cấu hình khóa API). Bạn vẫn có thể tải tài liệu.
        </div>
      )}

      <form
        onSubmit={submit}
        noValidate
        className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]"
      >
        <div className="space-y-4">
          {/* 1. Tai lieu */}
          <Section
            no={1}
            title="Tài liệu nguồn"
            required
            action={
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="flex items-center gap-1 text-[13px] font-medium text-[#2563EB] hover:underline"
              >
                <Plus className="size-3.5" /> Tải tài liệu mới
              </button>
            }
          >
            <DocumentPicker
              value={form.documentId || null}
              onChange={(id) => set("documentId", id ?? 0)}
              invalid={!!errors.documentId}
            />
            {errors.documentId && <FieldError>{errors.documentId}</FieldError>}
            {docQuery.isPending && form.documentId > 0 && <Skeleton className="mt-3 h-16" />}
            {doc && (
              <div className="mt-3 flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3">
                <DocIcon mimeType={doc.mimeType} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-slate-900">{doc.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px] text-slate-500">
                    <span>{doc.subjectId ? (subjectName ?? "—") : "Đề tổng hợp"}</span>·
                    <span>{doc.pageCount} trang</span>
                    <TextLayerChip hasTextLayer={doc.hasTextLayer} mimeType={doc.mimeType} />
                  </p>
                </div>
              </div>
            )}
          </Section>

          {/* 2. Che do */}
          <Section no={2} title="Chế độ sinh câu hỏi" required>
            <div role="radiogroup" aria-label="Chế độ sinh" className="grid grid-cols-2 gap-3">
              {(["FROM_DOCUMENT", "SPLIT_EXAM"] as GenerationMode[]).map((m) => {
                const active = form.mode === m;
                const Icon = m === "FROM_DOCUMENT" ? Sparkles : Scissors;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set("mode", m)}
                    className={cn(
                      "relative rounded-lg border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#7C3AED]/40 focus-visible:outline-none",
                      active
                        ? "border-[#C4B5FD] bg-[#F5F3FF]"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <span className="flex items-center gap-2 pr-6 text-[15px] font-semibold text-slate-900">
                      <Icon
                        className={cn("size-4", active ? "text-[#7C3AED]" : "text-slate-500")}
                        aria-hidden
                      />
                      {MODE_META[m].label}
                    </span>
                    <span
                      className={cn(
                        "mt-1.5 block text-[13px] leading-relaxed",
                        active ? "text-[#6D28D9]" : "text-slate-600",
                      )}
                    >
                      {MODE_META[m].description}
                    </span>
                    <span
                      className={cn(
                        "absolute top-4 right-4 flex size-5 items-center justify-center rounded-full border",
                        active ? "border-[#7C3AED] bg-[#7C3AED] text-white" : "border-slate-300 bg-white",
                      )}
                      aria-hidden
                    >
                      {active && <Check className="size-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </Section>

          {/* 3. Chuyen de */}
          <Section
            no={3}
            title="Chuyên đề kiến thức"
            required
            hint={
              !doc
                ? "Chọn tài liệu trước"
                : mixedDoc && !topicSubject
                  ? "Đề tổng hợp: chọn môn cần lấy câu trước"
                  : `Chọn 1–${LIMITS.maxTopics} chuyên đề môn ${subjectName ?? ""}`
            }
            action={
              <span className="text-[13px] text-slate-500 tabular-nums">
                {form.topicIds.length}/{LIMITS.maxTopics}
              </span>
            }
          >
            {mixedDoc && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <label htmlFor="job-mixed-subject" className="text-[13px] text-slate-600">
                  Môn trong đề tổng hợp
                </label>
                <SmallSelect
                  id="job-mixed-subject"
                  className="w-60"
                  value={mixedSubject}
                  onChange={(e) => {
                    setMixedSubject(e.target.value ? Number(e.target.value) : "");
                    set("topicIds", []);
                  }}
                >
                  <option value="">Chọn môn</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SmallSelect>
                {split && (
                  <span className="text-xs text-slate-500">Nên chọn khoảng trang chứa phần của môn này.</span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {form.topicIds.map((t) => {
                const e = index.byId.get(t);
                return (
                  <span
                    key={t}
                    title={e?.path.join(" › ")}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 py-1 pr-1 pl-2.5 text-[13px] text-blue-800"
                  >
                    {e?.name ?? `#${t}`}
                    <button
                      type="button"
                      aria-label={`Bỏ chuyên đề ${e?.name ?? t}`}
                      onClick={() =>
                        set(
                          "topicIds",
                          form.topicIds.filter((x) => x !== t),
                        )
                      }
                      className="rounded p-0.5 hover:bg-blue-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                );
              })}
              <div className={cn("w-60", !topicSubject && "pointer-events-none opacity-50")}>
                <TopicPicker
                  index={index}
                  multiple
                  max={LIMITS.maxTopics}
                  subjectId={topicSubject ?? -1}
                  value={form.topicIds}
                  onChange={(ids) => set("topicIds", ids)}
                  allowClear={false}
                  placeholder="+ Chọn từ cây chuyên đề"
                  triggerLabel="Chọn chuyên đề"
                  invalid={!!errors.topicIds}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              AI sẽ gắn mỗi câu vào một trong các chuyên đề đã chọn.
            </p>
            {errors.topicIds && <FieldError>{errors.topicIds}</FieldError>}
          </Section>

          {/* 4. Cau hinh */}
          <Section no={4} title="Cấu hình bộ câu hỏi">
            <div className="grid grid-cols-4 gap-3">
              <FormRow id="job-grade" label="Lớp" required>
                <SmallSelect
                  id="job-grade"
                  value={form.grade}
                  onChange={(e) => set("grade", Number(e.target.value))}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      Lớp {g}
                    </option>
                  ))}
                </SmallSelect>
              </FormRow>
              <FormRow id="job-type" label="Loại câu">
                <SmallSelect
                  id="job-type"
                  value={form.questionType ?? ""}
                  onChange={(e) => set("questionType", (e.target.value || null) as QuestionType | null)}
                >
                  <option value="">Tùy AI</option>
                  <option value="MCQ_4">Trắc nghiệm 4 phương án</option>
                  <option value="FILL_IN">Điền đáp án</option>
                </SmallSelect>
              </FormRow>
              <FormRow
                id="job-level"
                label={split ? "Ưu tiên mức độ" : "Mức độ"}
                hint={split ? "Câu trong đề giữ nguyên mức độ thật; chỉ là gợi ý" : undefined}
              >
                <SmallSelect
                  id="job-level"
                  value={form.difficulty ?? ""}
                  onChange={(e) => set("difficulty", (e.target.value || null) as Difficulty | null)}
                >
                  <option value="">{split ? "Không ưu tiên" : "Phân bố tự nhiên"}</option>
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_META[d].label}
                    </option>
                  ))}
                </SmallSelect>
              </FormRow>
              <FormRow
                id="job-count"
                label="Số câu"
                required
                error={errors.count}
                hint={split ? "Số câu tối đa lấy từ đề" : `1–${LIMITS.maxCount} câu`}
              >
                <TextInput
                  id="job-count"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={LIMITS.maxCount}
                  value={Number.isNaN(form.count) ? "" : form.count}
                  aria-invalid={errors.count ? true : undefined}
                  onChange={(e) => set("count", e.target.value === "" ? Number.NaN : Number(e.target.value))}
                />
              </FormRow>
            </div>
          </Section>

          {/* 5. Khoang trang */}
          {doc && isPdf(doc.mimeType) && (
            <Section no={5} title="Khoảng trang (PDF)">
              <div
                role="radiogroup"
                aria-label="Khoảng trang"
                className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px]"
              >
                <label
                  className={cn(
                    "flex items-center gap-2",
                    doc.pageCount > LIMITS.maxPagesPerJob
                      ? "cursor-not-allowed text-slate-400"
                      : "cursor-pointer",
                  )}
                >
                  <input
                    type="radio"
                    name="pageMode"
                    className="accent-primary size-4"
                    checked={form.pageMode === "all"}
                    disabled={doc.pageCount > LIMITS.maxPagesPerJob}
                    onChange={() => set("pageMode", "all")}
                  />
                  Toàn bộ tài liệu ({doc.pageCount} trang)
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="pageMode"
                    className="accent-primary size-4"
                    checked={form.pageMode === "range"}
                    onChange={() => {
                      setForm((f) => ({
                        ...f,
                        pageMode: "range",
                        pageFrom: f.pageFrom ?? 1,
                        pageTo: f.pageTo ?? Math.min(doc.pageCount, LIMITS.maxPagesPerJob),
                      }));
                      setServerErrors({});
                    }}
                  />
                  Chọn trang: từ
                </label>
                <PageInput
                  label="Trang bắt đầu"
                  value={form.pageFrom}
                  disabled={form.pageMode !== "range"}
                  invalid={!!errors.pageFrom}
                  onChange={(v) => set("pageFrom", v)}
                />
                <span>đến</span>
                <PageInput
                  label="Trang kết thúc"
                  value={form.pageTo}
                  disabled={form.pageMode !== "range"}
                  invalid={!!errors.pageFrom}
                  onChange={(v) => set("pageTo", v)}
                />
              </div>
              {(errors.pageFrom || errors.pageMode) && (
                <FieldError>{errors.pageFrom ?? errors.pageMode}</FieldError>
              )}
              {doc.pageCount > LIMITS.maxPagesPerJob && !errors.pageFrom && (
                <p className="mt-2 text-xs text-slate-500">
                  Tài liệu dài hơn {LIMITS.maxPagesPerJob} trang: mỗi yêu cầu gửi tối đa{" "}
                  {LIMITS.maxPagesPerJob} trang.
                </p>
              )}
            </Section>
          )}

          {/* 6. Ghi chu */}
          <Section
            no={doc && isPdf(doc.mimeType) ? 6 : 5}
            title="Ghi chú cho AI"
            action={
              <span
                className={cn(
                  "text-xs tabular-nums",
                  form.note.length > LIMITS.maxNote ? "text-red-600" : "text-slate-500",
                )}
              >
                {form.note.length}/{LIMITS.maxNote}
              </span>
            }
          >
            <TextArea
              aria-label="Ghi chú cho AI"
              value={form.note}
              rows={3}
              maxLength={LIMITS.maxNote}
              placeholder="VD: Tập trung vào bài toán thực tế về lãi suất; tránh câu chỉ hỏi định nghĩa."
              onChange={(e) => set("note", e.target.value)}
            />
            {errors.note && <FieldError>{errors.note}</FieldError>}
          </Section>

          {/* 7. Cac lop kiem tra */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              aria-expanded={checksOpen}
              onClick={() => setChecksOpen((v) => !v)}
              className="flex w-full items-center gap-2.5 px-5 py-4 text-left"
            >
              <ShieldCheck className="size-5 text-[#7C3AED]" aria-hidden />
              <span className="text-[15px] font-semibold text-slate-900">AI sẽ kiểm tra những gì?</span>
              <span className="rounded bg-[#F5F3FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#7C3AED]">
                5 lớp
              </span>
              <CheckPipeline className="ml-1" />
              <ChevronDown
                className={cn(
                  "ml-auto size-4 text-slate-500 transition-transform",
                  checksOpen && "rotate-180",
                )}
              />
            </button>
            {checksOpen && (
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                <CheckLegend />
                <p className="mt-3 text-xs text-slate-500">
                  Câu đạt vào ngân hàng ở trạng thái <b>Nháp</b>, nguồn <b>AI sinh</b>, và vẫn phải được duyệt
                  như câu thường.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* COT PHAI — uoc tinh chi phi */}
        <aside className="sticky top-20 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-slate-900">Ước tính chi phí</h2>
              <span className="rounded bg-[#F5F3FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#7C3AED]">
                Tạm tính
              </span>
            </div>
            {!request ? (
              <p className="mt-3 text-[13px] text-slate-500">
                Chọn tài liệu, chuyên đề và số câu để xem ước tính chi phí.
              </p>
            ) : estimate.isPending ? (
              <Skeleton className="mt-3 h-24" />
            ) : estimate.data ? (
              <>
                <p
                  className={cn(
                    "mt-2 text-[32px] font-bold tracking-tight tabular-nums",
                    overBudget ? "text-red-600" : "text-slate-900",
                  )}
                >
                  {formatUsd(estimate.data.estimatedCostUsd)}{" "}
                  <span className="text-sm font-medium text-slate-500">USD</span>
                </p>
                <p className="text-[13px] text-slate-500">
                  {estimate.data.pages} trang · {form.count} câu · đã gồm bước giải lại và kiểm tra mức độ
                </p>
                <div className={cn("mt-4 rounded-lg p-3.5", overBudget ? "bg-red-50" : "bg-slate-50")}>
                  <div className="mb-2.5 flex items-center justify-between text-[13px]">
                    <span className="font-medium text-slate-700">Ngân sách tháng {monthLabel()}</span>
                    <span className="text-slate-500 tabular-nums">{formatUsd(estimate.data.budgetUsd)}</span>
                  </div>
                  <BudgetBar
                    spent={estimate.data.monthSpentUsd}
                    pending={estimate.data.pendingEstimateUsd}
                    current={estimate.data.estimatedCostUsd}
                    budget={estimate.data.budgetUsd}
                  />
                </div>
                {overBudget && (
                  <p role="alert" className="mt-3 flex items-start gap-1.5 text-[13px] text-red-600">
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    Vượt ngân sách tháng. Giảm số câu/số trang hoặc liên hệ quản trị tăng ngân sách.
                  </p>
                )}
              </>
            ) : estErr && !disabled ? (
              <p role="alert" className="mt-3 flex items-start gap-1.5 text-[13px] text-red-600">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                {isApiError(estErr) ? estErr.message : "Không ước tính được chi phí."}
              </p>
            ) : disabled ? (
              <p className="mt-3 text-[13px] text-slate-500">
                Không ước tính được khi tính năng AI chưa bật.
              </p>
            ) : null}

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Chi phí thật thường thấp hơn ước tính. Thời gian chạy khoảng 1–5 phút.
            </p>

            {serverErrors.form && (
              <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {serverErrors.form}
              </p>
            )}

            <Button
              type="submit"
              className="mt-4 h-11 w-full text-[14px]"
              disabled={create.isPending || disabled || overBudget}
            >
              <Sparkles /> {create.isPending ? "Đang tạo…" : "Bắt đầu sinh câu hỏi"}
            </Button>
            <Button asChild type="button" variant="secondary" className="mt-2 h-10 w-full">
              <Link href="/admin/ai/yeu-cau">Hủy</Link>
            </Button>
          </div>
        </aside>
      </form>

      <UploadDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        defaultSubjectId={doc?.subjectId ?? undefined}
        onUploaded={(d) => set("documentId", d.id)}
      />
    </>
  );
}

const monthLabel = () => {
  const d = new Date();
  return `${d.getMonth() + 1}/${d.getFullYear()}`;
};

function Section({
  no,
  title,
  required,
  hint,
  action,
  children,
}: {
  no: number;
  title: string;
  required?: boolean;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-5 py-4">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-[15px] font-semibold text-slate-900">
          {no}. {title}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </h2>
        {hint && <span className="text-[13px] text-slate-500">({hint})</span>}
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
    </section>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1 text-[13px] text-red-600">
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function PageInput({
  label,
  value,
  disabled,
  invalid,
  onChange,
}: {
  label: string;
  value: number | null;
  disabled: boolean;
  invalid: boolean;
  onChange: (v: number | null) => void;
}) {
  return (
    <TextInput
      type="number"
      min={1}
      aria-label={label}
      className="w-20 text-center"
      disabled={disabled}
      aria-invalid={invalid && !disabled ? true : undefined}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
    />
  );
}

/** O chon tai lieu co tim kiem (100 tai lieu moi nhat). */
function DocumentPicker({
  value,
  onChange,
  invalid,
}: {
  value: number | null;
  onChange: (id: number | null) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const docs = useDocuments(undefined, 1, 100);
  const { byId } = useSubjectLookup();
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const items = (docs.data?.items ?? []).filter(
    (d) => !q.trim() || fold(`${d.title} ${d.fileName}`).includes(fold(q.trim())),
  );
  const selected: SourceDocument | undefined = docs.data?.items.find((d) => d.id === value);
  return (
    <Popover.Root open={open} onOpenChange={(v) => (setOpen(v), v || setQ(""))}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label="Chọn tài liệu nguồn"
          className={cn(
            "flex h-10 w-full items-center gap-2 rounded-md border bg-slate-50 px-3 text-left text-sm focus-visible:ring-2 focus-visible:outline-none",
            invalid
              ? "border-red-500 focus-visible:ring-red-200"
              : "focus-visible:ring-primary/25 border-slate-200",
          )}
        >
          <Search className="size-4 text-slate-400" aria-hidden />
          <span className={cn("min-w-0 flex-1 truncate", !selected && "text-slate-400")}>
            {selected ? selected.title : "Tìm tài liệu trong kho…"}
          </span>
          <ChevronsUpDown className="size-4 text-slate-400" aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[var(--radix-popover-trigger-width)] rounded-lg border border-slate-200 bg-white shadow-xl focus:outline-none"
        >
          <div className="border-b border-slate-200 p-2">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên tài liệu hoặc tên tệp"
              aria-label="Tìm tài liệu"
              className="focus-visible:border-primary h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[13px] focus-visible:bg-white focus-visible:outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-80 overflow-y-auto py-1">
            {docs.isPending && (
              <li className="px-3 py-4 text-center text-[13px] text-slate-500">Đang tải…</li>
            )}
            {!docs.isPending && items.length === 0 && (
              <li className="px-3 py-6 text-center text-[13px] text-slate-500">Không có tài liệu phù hợp</li>
            )}
            {items.map((d) => (
              <li
                key={d.id}
                role="option"
                aria-selected={d.id === value}
                tabIndex={0}
                onClick={() => {
                  onChange(d.id);
                  setOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onChange(d.id);
                    setOpen(false);
                  }
                }}
                className="flex cursor-pointer items-center gap-3 px-3 py-2 outline-none hover:bg-slate-50 focus-visible:bg-slate-100"
              >
                <DocIcon mimeType={d.mimeType} className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-slate-900">{d.title}</p>
                  <p className="text-xs text-slate-500">
                    {d.subjectId ? byId.get(d.subjectId)?.name : "Đề tổng hợp"} · {d.pageCount} trang
                    {!d.hasTextLayer && " · bản scan/ảnh"}
                  </p>
                </div>
                {d.id === value && <Check className="text-primary size-4" aria-hidden />}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
