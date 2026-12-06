"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { FormRow, SmallSelect, TextArea, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDocuments } from "@/features/aigen/api";
import { BudgetBar, DocIcon, TextLayerChip } from "@/features/aigen/components/ai-ui";
import { UploadDocumentDialog } from "@/features/aigen/components/upload-document-dialog";
import { formatUsd, isPdf, toNumber } from "@/features/aigen/config";
import type { SourceDocument } from "@/features/aigen/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useCreateLessonJob, useLessonEstimate } from "../api";
import type { CreateLessonJobRequest } from "../types";
import { AI_PURPLE } from "./lesson-ai-ui";

const MAX_DOCS = 3;
const MAX_PAGES = 40;

interface Row {
  documentId: number | null;
  from: string;
  to: string;
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Hop thoai "Soan bang AI" (mot trang): chuyen de chon san, 1–3 tai lieu tu kho (hoac tai moi), khoang trang,
 * ghi chu, uoc tinh chi phi + ngan sach thang. Bat dau -> chuyen sang trang theo doi job / duyet ban nhap.
 */
export function ComposeLessonDialog({
  open,
  onOpenChange,
  topic,
  subjectId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  topic: { id: number; name: string; path: string; grade: number | null };
  subjectId: number;
}) {
  const router = useRouter();
  const docs = useDocuments(subjectId, 1, 100);
  const create = useCreateLessonJob();
  const [rows, setRows] = React.useState<Row[]>([{ documentId: null, from: "", to: "" }]);
  const [note, setNote] = React.useState("");
  const [uploading, setUploading] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRows([{ documentId: null, from: "", to: "" }]);
      setNote("");
      setError(null);
    }
  }

  const list = docs.data?.items ?? [];
  const byId = new Map(list.map((d) => [d.id, d]));
  const pagesOf = (r: Row) => {
    const d = r.documentId ? byId.get(r.documentId) : null;
    if (!d) return 0;
    if (!isPdf(d.mimeType)) return 1;
    const f = Number(r.from) || 1;
    const t = Number(r.to) || d.pageCount;
    return t >= f ? t - f + 1 : 0;
  };
  const rowError = (r: Row): string | null => {
    const d = r.documentId ? byId.get(r.documentId) : null;
    if (!d || !isPdf(d.mimeType)) return null;
    const f = Number(r.from) || 1;
    const t = Number(r.to) || d.pageCount;
    if (f > t) return "Trang bắt đầu lớn hơn trang kết thúc";
    if (t > d.pageCount) return `Tài liệu chỉ có ${d.pageCount} trang`;
    return null;
  };
  const totalPages = rows.reduce((n, r) => n + pagesOf(r), 0);
  const chosen = rows.filter((r) => r.documentId);
  const invalid = rows.some(rowError) || totalPages > MAX_PAGES || !chosen.length;

  const request: CreateLessonJobRequest | null = invalid
    ? null
    : {
        topicId: topic.id,
        documents: chosen.map((r) => ({
          documentId: r.documentId!,
          pageFrom: r.from ? Number(r.from) : null,
          pageTo: r.to ? Number(r.to) : null,
        })),
        note: note.trim() || null,
      };
  const debounced = useDebounced(request ? JSON.stringify(request) : null, 450);
  const estimate = useLessonEstimate(debounced ? (JSON.parse(debounced) as CreateLessonJobRequest) : null);
  const est = estimate.data;

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  const start = () => {
    if (!request) return;
    setError(null);
    create.mutate(request, {
      onSuccess: (job) => {
        toast.success("Đã xếp hàng soạn bài bằng AI");
        onOpenChange(false);
        router.push(`/admin/kien-thuc/ban-nhap/moi?job=${job.id}`);
      },
      onError: (e) => setError(isApiError(e) ? e.message : "Không tạo được yêu cầu soạn bài"),
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !create.isPending && onOpenChange(v)}>
        <DialogContent className="max-h-[92dvh] max-w-[720px] overflow-y-auto rounded-xl p-0">
          <div className="border-b border-violet-100 bg-gradient-to-r from-[#F5F3FF] to-white px-6 py-4">
            <DialogTitle className={cn("flex items-center gap-2 text-lg", AI_PURPLE)}>
              <Sparkles className="size-5" aria-hidden /> Soạn bài bằng AI
            </DialogTitle>
            <DialogDescription className="mt-1 text-[13px] text-slate-600">
              AI viết lại tài liệu thành một bài theo khung chuẩn 7 khối. Bài chỉ hiện với học sinh sau khi
              bạn duyệt và xuất bản.
            </DialogDescription>
          </div>
          <form
            className="space-y-5 px-6 py-5"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <div className="rounded-lg bg-slate-50 px-3 py-2 text-[13px]">
              <span className="text-slate-500">Chuyên đề: </span>
              <span className="font-medium text-slate-800">{topic.path || topic.name}</span>
              {topic.grade && <span className="text-slate-500"> · Lớp {topic.grade}</span>}
            </div>

            <fieldset className="space-y-3">
              <legend className="mb-1 text-[13px] font-medium text-slate-700">
                Tài liệu nguồn <span className="text-red-600">*</span>{" "}
                <span className="font-normal text-slate-500">
                  (1–{MAX_DOCS} tài liệu, tối đa {MAX_PAGES} trang)
                </span>
              </legend>
              {rows.map((r, i) => {
                const d = r.documentId ? byId.get(r.documentId) : null;
                const err = rowError(r);
                const taken = new Set(rows.filter((_, k) => k !== i).map((x) => x.documentId));
                return (
                  <div key={i} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded bg-violet-100 text-xs font-bold text-violet-700">
                        {i + 1}
                      </span>
                      <SmallSelect
                        aria-label={`Tài liệu ${i + 1}`}
                        className="min-w-0 flex-1"
                        value={r.documentId ?? ""}
                        onChange={(e) =>
                          setRow(i, { documentId: Number(e.target.value) || null, from: "", to: "" })
                        }
                      >
                        <option value="">
                          {docs.isPending ? "Đang tải kho tài liệu…" : "— Chọn tài liệu trong kho —"}
                        </option>
                        {list.map((x) => (
                          <option key={x.id} value={x.id} disabled={taken.has(x.id)}>
                            {x.title} ({isPdf(x.mimeType) ? `${x.pageCount} trang` : "ảnh"})
                          </option>
                        ))}
                      </SmallSelect>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-9"
                        onClick={() => setUploading(i)}
                      >
                        <Upload /> Tải mới
                      </Button>
                      {rows.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-9 px-2"
                          aria-label={`Bỏ tài liệu ${i + 1}`}
                          onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))}
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                    {d && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 pl-8">
                        <DocIcon mimeType={d.mimeType} className="size-4" />
                        <TextLayerChip hasTextLayer={d.hasTextLayer} mimeType={d.mimeType} />
                        {isPdf(d.mimeType) && (
                          <span className="flex items-center gap-1.5 text-[13px] text-slate-600">
                            Trang
                            <TextInput
                              aria-label={`Từ trang, tài liệu ${i + 1}`}
                              className="h-8 w-16 text-center"
                              inputMode="numeric"
                              placeholder="1"
                              value={r.from}
                              onChange={(e) => setRow(i, { from: e.target.value.replace(/\D/g, "") })}
                            />
                            –
                            <TextInput
                              aria-label={`Đến trang, tài liệu ${i + 1}`}
                              className="h-8 w-16 text-center"
                              inputMode="numeric"
                              placeholder={String(d.pageCount)}
                              value={r.to}
                              onChange={(e) => setRow(i, { to: e.target.value.replace(/\D/g, "") })}
                            />
                            <span className="text-slate-500">/ {d.pageCount}</span>
                          </span>
                        )}
                      </div>
                    )}
                    {err && (
                      <p role="alert" className="mt-1.5 pl-8 text-[13px] text-red-600">
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={rows.length >= MAX_DOCS}
                  onClick={() => setRows((rs) => [...rs, { documentId: null, from: "", to: "" }])}
                >
                  <Plus /> Thêm tài liệu
                </Button>
                <span
                  className={cn(
                    "text-[13px] tabular-nums",
                    totalPages > MAX_PAGES ? "text-red-600" : "text-slate-500",
                  )}
                >
                  Tổng {totalPages} / {MAX_PAGES} trang
                </span>
              </div>
              {!docs.isPending && !list.length && (
                <p className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-[13px] text-slate-600">
                  <FilePlus2 className="size-4" aria-hidden /> Kho tài liệu của môn này còn trống — bấm “Tải
                  mới” để thêm.
                </p>
              )}
            </fieldset>

            <FormRow
              id="compose-note"
              label="Ghi chú cho AI"
              hint="Ví dụ: “tập trung công thức đổi cơ số”, “bỏ phần lịch sử ra đời”."
            >
              <TextArea
                id="compose-note"
                rows={2}
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </FormRow>

            <div className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-slate-700">Ước tính chi phí</span>
                <span className={cn("text-lg font-bold tabular-nums", AI_PURPLE)} aria-live="polite">
                  {est ? `~${formatUsd(est.estimatedCostUsd)}` : request ? "…" : "—"}
                </span>
              </div>
              {est ? (
                <BudgetBar
                  spent={est.monthSpentUsd}
                  pending={est.pendingUsd}
                  current={est.estimatedCostUsd}
                  budget={est.budgetUsd}
                />
              ) : (
                <p className="text-[13px] text-slate-500">Chọn tài liệu để xem ước tính.</p>
              )}
              {est && !est.withinBudget && (
                <p role="alert" className="mt-2 text-[13px] text-red-600">
                  Vượt ngân sách AI tháng này ({formatUsd(toNumber(est.budgetUsd))}). Hãy thu hẹp khoảng trang
                  hoặc đợi tháng sau.
                </p>
              )}
              {estimate.isError && (
                <p role="alert" className="mt-2 text-[13px] text-red-600">
                  {isApiError(estimate.error) ? estimate.error.message : "Không ước tính được"}
                </p>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
                disabled={create.isPending}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-[#7C3AED] hover:bg-[#6D28D9]"
                disabled={!request || create.isPending || (est != null && !est.withinBudget)}
              >
                <Sparkles /> {create.isPending ? "Đang xếp hàng…" : "Bắt đầu soạn"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <UploadDocumentDialog
        open={uploading != null}
        onOpenChange={(v) => !v && setUploading(null)}
        defaultSubjectId={subjectId}
        onUploaded={(doc: SourceDocument) => {
          if (uploading != null) setRow(uploading, { documentId: doc.id, from: "", to: "" });
          setUploading(null);
        }}
      />
    </>
  );
}
