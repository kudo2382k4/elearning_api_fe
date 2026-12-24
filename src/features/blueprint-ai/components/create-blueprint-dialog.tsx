"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { FormRow, SmallSelect, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDocuments } from "@/features/aigen/api";
import { BudgetBar, DocIcon, TextLayerChip } from "@/features/aigen/components/ai-ui";
import { UploadDocumentDialog } from "@/features/aigen/components/upload-document-dialog";
import { MIXED_SUBJECT } from "@/features/aigen/types";
import { formatUsd, isPdf, toNumber } from "@/features/aigen/config";
import { cn } from "@/lib/utils/cn";
import { errorMessage, useBlueprintEstimate, useCreateBlueprintJob } from "../api";

const CODE_RE = /^[A-Z0-9_]{3,50}$/;
const AI_PURPLE = "text-[#7C3AED]";

/**
 * Hop thoai "Tao tu de thi": chon de trong kho (hoac tai moi), goi y ma / ten ma tran, xem uoc tinh chi phi.
 * Bat dau -> sang trang ban nhap de theo doi va duyet. Ma tran chi duoc luu khi admin bam Luu trong trinh soan.
 */
export function CreateBlueprintDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  // Noi dung chi mount khi mo -> moi lan mo la form moi
  return open ? <CreateBlueprintForm onOpenChange={onOpenChange} /> : null;
}

function CreateBlueprintForm({ onOpenChange }: { onOpenChange: (v: boolean) => void }) {
  const open = true;
  const router = useRouter();
  const docs = useDocuments(undefined, 1, 100);
  const create = useCreateBlueprintJob();
  const [documentId, setDocumentId] = React.useState<number | null>(null);
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const estimate = useBlueprintEstimate(documentId);
  const est = estimate.data;
  const list = docs.data?.items ?? [];
  const doc = list.find((d) => d.id === documentId) ?? null;
  const codeError =
    code !== "" && !CODE_RE.test(code) ? "Chỉ gồm chữ in hoa, số, gạch dưới; 3–50 ký tự" : null;

  const start = () => {
    if (!documentId || codeError) return;
    setError(null);
    create.mutate(
      { documentId, code: code || undefined, name: name.trim() || undefined },
      {
        onSuccess: (d) => {
          toast.success("Đã xếp hàng phân tích đề");
          onOpenChange(false);
          router.push(`/admin/ma-tran-de/ban-nhap/${d.id}`);
        },
        onError: (e) => setError(errorMessage(e, "Không tạo được yêu cầu phân tích")),
      },
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !create.isPending && onOpenChange(v)}>
        <DialogContent className="max-h-[92dvh] max-w-[640px] overflow-y-auto rounded-xl p-0">
          <div className="border-b border-violet-100 bg-gradient-to-r from-[#F5F3FF] to-white px-6 py-4">
            <DialogTitle className={cn("flex items-center gap-2 text-lg", AI_PURPLE)}>
              <Sparkles className="size-5" aria-hidden /> Tạo ma trận từ đề thi
            </DialogTitle>
            <DialogDescription className="mt-1 text-[13px] text-slate-600">
              AI đọc đề và lập bảng kê từng câu (phần, môn, loại câu, chùm, mức độ); hệ thống tự cộng thành ma
              trận nháp. Bạn duyệt, sửa rồi mới lưu. Ma trận lưu ở trạng thái Không dùng.
            </DialogDescription>
          </div>
          <form
            className="space-y-5 px-6 py-5"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <FormRow id="bp-doc" label="Đề thi (PDF hoặc ảnh)" required>
              <div className="flex gap-2">
                <SmallSelect
                  id="bp-doc"
                  className="min-w-0 flex-1"
                  value={documentId ?? ""}
                  onChange={(e) => setDocumentId(Number(e.target.value) || null)}
                >
                  <option value="">
                    {docs.isPending ? "Đang tải kho tài liệu…" : "— Chọn đề trong kho —"}
                  </option>
                  {(
                    [
                      ["Đề thi tổng hợp", list.filter((d) => d.subjectId == null)],
                      ["Tài liệu theo môn", list.filter((d) => d.subjectId != null)],
                    ] as const
                  ).map(([label, group]) =>
                    group.length ? (
                      <optgroup key={label} label={label}>
                        {group.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.title} ({isPdf(d.mimeType) ? `${d.pageCount} trang` : "ảnh"})
                          </option>
                        ))}
                      </optgroup>
                    ) : null,
                  )}
                </SmallSelect>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-9"
                  onClick={() => setUploading(true)}
                >
                  <Upload /> Tải đề mới
                </Button>
              </div>
            </FormRow>
            {doc && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[13px]">
                <DocIcon mimeType={doc.mimeType} className="size-4" />
                <span className="font-medium text-slate-800">{doc.title}</span>
                <TextLayerChip hasTextLayer={doc.hasTextLayer} mimeType={doc.mimeType} />
                {est && est.calls > 1 && (
                  <span className="text-slate-600">Đề dài: AI đọc thành {est.calls} lượt</span>
                )}
              </div>
            )}
            {!docs.isPending && !list.length && (
              <p className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-[13px] text-slate-600">
                <FilePlus2 className="size-4" aria-hidden /> Kho tài liệu còn trống — bấm “Tải đề mới”.
              </p>
            )}

            <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-4">
              <FormRow
                id="bp-hint-code"
                label="Mã ma trận gợi ý"
                error={codeError}
                hint="Bỏ trống: AI_DE_<số>"
              >
                <TextInput
                  id="bp-hint-code"
                  className="font-mono uppercase"
                  maxLength={50}
                  value={code}
                  aria-invalid={!!codeError || undefined}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, "_"))}
                  placeholder="HSA_THU_01"
                />
              </FormRow>
              <FormRow id="bp-hint-name" label="Tên gợi ý" hint="Bỏ trống: lấy tên ghi trên đề">
                <TextInput
                  id="bp-hint-name"
                  maxLength={255}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </FormRow>
            </div>

            <div className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-slate-700">Ước tính chi phí</span>
                <span className={cn("text-lg font-bold tabular-nums", AI_PURPLE)} aria-live="polite">
                  {est ? `~${formatUsd(est.estimatedCostUsd)}` : documentId ? "…" : "—"}
                </span>
              </div>
              {est ? (
                <BudgetBar
                  spent={est.spentUsd}
                  pending={est.pendingUsd}
                  current={est.estimatedCostUsd}
                  budget={est.budgetUsd}
                />
              ) : (
                <p className="text-[13px] text-slate-500">Chọn đề để xem ước tính.</p>
              )}
              {est && !est.withinBudget && (
                <p role="alert" className="mt-2 text-[13px] text-red-600">
                  Vượt ngân sách AI tháng này ({formatUsd(toNumber(est.budgetUsd))}).
                </p>
              )}
              {estimate.isError && (
                <p role="alert" className="mt-2 text-[13px] text-red-600">
                  {errorMessage(estimate.error, "Không ước tính được")}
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
                disabled={
                  !documentId || !!codeError || create.isPending || (est != null && !est.withinBudget)
                }
              >
                <Sparkles /> {create.isPending ? "Đang xếp hàng…" : "Phân tích đề"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <UploadDocumentDialog
        open={uploading}
        onOpenChange={setUploading}
        defaultSubjectId={MIXED_SUBJECT}
        onUploaded={(d) => {
          setDocumentId(d.id);
          void docs.refetch();
        }}
      />
    </>
  );
}
