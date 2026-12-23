"use client";

import * as React from "react";
import { CircleAlert, CloudUpload, FileUp, X } from "lucide-react";
import { toast } from "sonner";
import { FormRow, SmallSelect, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSubjectLookup } from "@/features/content/api/admin";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useUploadDocument } from "../api";
import { LIMITS, formatBytes, stripExtension, validateFile } from "../config";
import {
  AiErrorCode,
  MIXED_SUBJECT,
  MIXED_SUBJECT_LABEL,
  type DocumentSubject,
  type SourceDocument,
} from "../types";
import { DocIcon } from "./ai-ui";

/**
 * Dialog tai tai lieu nguon: keo tha / chon tep, ten, mon, xac nhan quyen su dung.
 * Kiem tra duoi + dung luong phia trinh duyet; loi may chu hien ngay trong dialog.
 */
export function UploadDocumentDialog({
  open,
  onOpenChange,
  defaultSubjectId,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Mon chon san; MIXED_SUBJECT = de thi tong hop nhieu mon. */
  defaultSubjectId?: DocumentSubject;
  onUploaded?: (doc: SourceDocument) => void;
}) {
  const { subjects } = useSubjectLookup();
  const upload = useUploadDocument();
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [subjectId, setSubjectId] = React.useState<DocumentSubject | "">(defaultSubjectId ?? "");
  const [rights, setRights] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setFileError(null);
    setTitle("");
    setSubjectId(defaultSubjectId ?? "");
    setRights(false);
    setTouched(false);
    setServerError(null);
    upload.reset();
  };

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    const err = validateFile(f);
    setFileError(err);
    setServerError(null);
    setFile(err ? null : f);
    if (!err && !title.trim()) setTitle(stripExtension(f.name).replace(/[_]+/g, " ").slice(0, 255));
  };

  const titleError = touched && !title.trim() ? "Nhập tên tài liệu" : null;
  const subjectError = touched && !subjectId ? "Chọn môn học hoặc đề thi tổng hợp" : null;
  const mixed = subjectId === MIXED_SUBJECT;
  const missingFile = touched && !file && !fileError ? "Chọn tệp tài liệu" : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!file || !title.trim() || !subjectId || !rights) return;
    setServerError(null);
    upload.mutate(
      {
        file,
        title: title.trim(),
        subjectId: subjectId === MIXED_SUBJECT ? null : Number(subjectId),
        rightsConfirmed: rights,
      },
      {
        onSuccess: (doc) => {
          const existed =
            doc.fileName === file.name && Date.now() - new Date(doc.createdAt).getTime() > 60_000;
          if (existed) toast.info("Tài liệu này đã có trong kho, dùng lại bản đã tải");
          else toast.success(`Đã tải “${doc.title}” · ${doc.pageCount} trang`);
          onUploaded?.(doc);
          reset();
          onOpenChange(false);
        },
        onError: (err) => {
          if (
            isApiError(err) &&
            (err.code === AiErrorCode.DOCUMENT_UNSUPPORTED || err.code === AiErrorCode.DOCUMENT_TOO_LARGE)
          ) {
            setFileError(err.message);
          } else {
            setServerError(isApiError(err) ? err.message : "Tải lên không thành công, vui lòng thử lại.");
          }
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && upload.isPending) return;
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-[600px] rounded-xl p-0">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
          <span className="flex size-8 items-center justify-center rounded-md bg-[#F5F3FF] text-[#7C3AED]">
            <FileUp className="size-4" aria-hidden />
          </span>
          <DialogTitle className="text-[17px] font-semibold">Tải tài liệu nguồn mới</DialogTitle>
        </div>
        <DialogDescription className="sr-only">
          Tải tệp PDF hoặc ảnh để AI sinh hoặc tách câu hỏi.
        </DialogDescription>

        <form onSubmit={submit} noValidate>
          <div className="space-y-4 px-5 py-5">
            {/* DropZone */}
            <div>
              <div
                role="button"
                tabIndex={0}
                aria-describedby="dz-hint"
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pick(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors focus-visible:ring-2 focus-visible:ring-[#7C3AED]/40 focus-visible:outline-none",
                  dragging
                    ? "border-[#7C3AED] bg-[#F5F3FF]"
                    : fileError || missingFile
                      ? "border-red-300 bg-red-50/40"
                      : "border-[#C4B5FD] bg-[#FAF8FF] hover:bg-[#F5F3FF]",
                )}
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#7C3AED]">
                  <CloudUpload className="size-5" aria-hidden />
                </span>
                <p className="text-[14px] text-slate-800">
                  Kéo thả tệp PDF hoặc ảnh vào đây ·{" "}
                  <span className="font-medium text-[#2563EB]">hoặc Chọn tệp</span>
                </p>
                <p id="dz-hint" className="text-[12.5px] text-slate-500">
                  PDF (không đặt mật khẩu), PNG, JPG · tối đa {LIMITS.maxFileMb}MB, {LIMITS.maxPages} trang ·
                  File Word hãy xuất sang PDF trước
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Chọn tệp tài liệu"
                  onChange={(e) => {
                    pick(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
              {(fileError || missingFile) && (
                <p role="alert" className="mt-1.5 flex items-start gap-1 text-[13px] text-red-600">
                  <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {fileError ?? missingFile}
                </p>
              )}
              {file && (
                <div className="mt-2 flex items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2">
                  <DocIcon
                    mimeType={file.type || (file.name.endsWith(".pdf") ? "application/pdf" : "image/png")}
                    className="size-8"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-slate-800">{file.name}</p>
                    <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
                  </div>
                  {!upload.isPending && (
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      aria-label="Bỏ tệp đã chọn"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <FormRow id="doc-title" label="Tên tài liệu" required error={titleError}>
              <TextInput
                id="doc-title"
                value={title}
                maxLength={255}
                placeholder="Ví dụ: Đề cương Toán 12 - Giải tích"
                aria-invalid={titleError ? true : undefined}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormRow>

            <FormRow id="doc-subject" label="Môn học" required error={subjectError}>
              <SmallSelect
                id="doc-subject"
                value={subjectId}
                aria-invalid={subjectError ? true : undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  setSubjectId(v === MIXED_SUBJECT ? MIXED_SUBJECT : v ? Number(v) : "");
                }}
              >
                <option value="">Chọn môn</option>
                <option value={MIXED_SUBJECT}>{MIXED_SUBJECT_LABEL}</option>
                <optgroup label="Theo môn">
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              </SmallSelect>
              {mixed && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Dùng cho đề có nhiều môn, ví dụ đề HSA đủ 3 phần. Có thể tạo ma trận đề từ đề này; khi sinh
                  hoặc tách câu thì chọn môn ở bước tạo yêu cầu.
                </p>
              )}
            </FormRow>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => setRights(e.target.checked)}
                className="accent-primary mt-0.5 size-4 shrink-0"
              />
              <span>
                Tôi xác nhận có quyền sử dụng tài liệu này cho mục đích soạn câu hỏi (tài liệu tự biên soạn,
                được cấp phép, hoặc đề thi công khai).
              </span>
            </label>

            {upload.isPending && (
              <div aria-live="polite">
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>{upload.progress < 100 ? "Đang tải lên…" : "Đang đọc tài liệu…"}</span>
                  <span className="tabular-nums">{upload.progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-[#7C3AED] transition-all"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
              </div>
            )}
            {serverError && (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700"
              >
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                {serverError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9"
              disabled={upload.isPending}
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" className="h-9" disabled={!rights || upload.isPending}>
              <CloudUpload /> {upload.isPending ? "Đang tải lên…" : "Tải lên"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
