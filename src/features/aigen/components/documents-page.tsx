"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Database, FileStack, MoreHorizontal, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ConfirmDialog,
  EmptyFiltered,
  Pagination,
  SmallSelect,
  relativeTime,
} from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useSubjectLookup } from "@/features/content/api/admin";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import { useDeleteDocument, useDocuments } from "../api";
import { formatBytes } from "../config";
import { MIXED_SUBJECT, type DocumentSubject, type SourceDocument } from "../types";
import { DocIcon, TextLayerChip, useUserLabel } from "./ai-ui";
import { UploadDocumentDialog } from "./upload-document-dialog";

type LayerFilter = "all" | "text" | "scan";
const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

/** C8 — Kho tai lieu nguon cho AI. Bo loc dong bo URL (?subjectId=&lop=&page=). */
export function DocumentsPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const rawSubject = sp.get("subjectId");
  const subjectId: DocumentSubject | undefined =
    rawSubject === MIXED_SUBJECT ? MIXED_SUBJECT : num(rawSubject);
  const page = num(sp.get("page")) ?? 1;
  const layer = (["text", "scan"].includes(sp.get("lop") ?? "") ? sp.get("lop") : "all") as LayerFilter;
  const update = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "" || v === "all") next.delete(k);
      else next.set(k, String(v));
    }
    if (!("page" in patch)) next.delete("page");
    if (next.get("page") === "1") next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const { subjects, byId } = useSubjectLookup();
  const list = useDocuments(subjectId, page, 20);
  const del = useDeleteDocument();
  const userLabel = useUserLabel();
  const [uploadOpen, setUploadOpen] = React.useState(sp.get("tai") === "1");
  const [justUploaded, setJustUploaded] = React.useState<number | null>(null);
  const [deleting, setDeleting] = React.useState<SourceDocument | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  // Loc lop chu phia trinh duyet (API chua co tham so nay) tren trang hien tai.
  const items = (list.data?.items ?? []).filter((d) =>
    layer === "all" ? true : layer === "text" ? d.hasTextLayer : !d.hasTextLayer,
  );
  const total = list.data?.totalElements ?? 0;
  const totalPages = items.reduce((n, d) => n + d.pageCount, 0);

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "AI sinh đề", href: "/admin/ai/yeu-cau" }, { label: "Tài liệu nguồn" }]}
        title={
          <>
            Tài liệu nguồn
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] px-2 py-0.5 text-xs font-semibold text-[#7C3AED]">
              <Sparkles className="size-3" aria-hidden /> AI
            </span>
          </>
        }
        meta={
          <span className="text-slate-500">
            Tài liệu dùng để AI sinh hoặc tách câu hỏi. Chỉ tải tài liệu bạn có quyền sử dụng.
          </span>
        }
        actions={
          <>
            {list.data && (
              <span className="flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[13px] text-slate-600">
                <Database className="size-3.5 text-slate-400" aria-hidden />
                {formatNumber(total)} tài liệu
                {layer === "all" && list.data.totalPages <= 1 && ` · ${formatNumber(totalPages)} trang`}
              </span>
            )}
            <Button size="sm" className="h-9" onClick={() => setUploadOpen(true)}>
              <Plus /> Tải tài liệu
            </Button>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
        <SmallSelect
          aria-label="Lọc theo môn"
          className="w-56"
          value={subjectId ?? ""}
          onChange={(e) => update({ subjectId: e.target.value || undefined })}
        >
          <option value="">Tất cả môn học</option>
          <option value={MIXED_SUBJECT}>Đề thi tổng hợp</option>
          <optgroup label="Theo môn">
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </optgroup>
        </SmallSelect>
        <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
        <div role="radiogroup" aria-label="Lớp chữ" className="flex gap-1">
          {(
            [
              ["all", "Tất cả"],
              ["text", "Có lớp chữ"],
              ["scan", "Bản scan / ảnh"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={layer === v}
              onClick={() => update({ lop: v })}
              className={cn(
                "rounded-md px-3 py-1.5 text-[13px] font-medium",
                layer === v ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="ml-auto pr-2 text-[13px] text-slate-500">Hiển thị {items.length} tài liệu</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed border-collapse text-[13px]">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr className="border-b border-slate-200">
                <Th>Tên tài liệu</Th>
                <Th className="w-[150px]">Môn</Th>
                <Th className="w-[84px] text-right">Số trang</Th>
                <Th className="w-[96px] text-right">Dung lượng</Th>
                <Th className="w-[120px]">Lớp chữ</Th>
                <Th className="w-[130px]">Người tải</Th>
                <Th className="w-[110px]">Ngày tải</Th>
                <Th className="w-[170px] text-right">
                  <span className="sr-only">Thao tác</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {list.isPending ? (
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td colSpan={8} className="px-3 py-3">
                      <Skeleton className="h-7" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    {subjectId || layer !== "all" ? (
                      <EmptyFiltered
                        message="Không có tài liệu nào khớp bộ lọc"
                        onClear={() => update({ subjectId: undefined, lop: undefined })}
                      />
                    ) : (
                      <EmptyDocuments onUpload={() => setUploadOpen(true)} />
                    )}
                  </td>
                </tr>
              ) : (
                items.map((d) => (
                  <tr
                    key={d.id}
                    className={cn(
                      "border-b border-slate-100 hover:bg-[#F8FAFC]",
                      justUploaded === d.id && "bg-[#F5F3FF]/60",
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <DocIcon mimeType={d.mimeType} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900" title={d.title}>
                            {d.title}
                          </p>
                          <p className="truncate text-xs text-slate-500" title={d.fileName}>
                            {d.fileName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="truncate px-3 text-slate-700">
                      {d.subjectId ? (
                        (byId.get(d.subjectId)?.name ?? `#${d.subjectId}`)
                      ) : (
                        <span className="rounded bg-violet-50 px-1.5 py-0.5 text-xs font-medium text-violet-700">
                          Đề tổng hợp
                        </span>
                      )}
                    </td>
                    <td className="px-3 text-right tabular-nums">{d.pageCount} trang</td>
                    <td className="px-3 text-right text-slate-600 tabular-nums">
                      {formatBytes(d.sizeBytes)}
                    </td>
                    <td className="px-3">
                      <TextLayerChip hasTextLayer={d.hasTextLayer} mimeType={d.mimeType} />
                    </td>
                    <td className="truncate px-3 text-slate-700">{userLabel(d.uploadedBy)}</td>
                    <td className="px-3 text-slate-600" title={formatDateTime(d.createdAt)}>
                      {relativeTime(d.createdAt)}
                    </td>
                    <td className="px-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="h-8 bg-[#F5F3FF] px-2.5 text-[#7C3AED] hover:bg-[#EDE9FE]"
                        >
                          <Link href={`/admin/ai/tao?documentId=${d.id}`}>
                            <Sparkles /> Sinh câu hỏi
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`Thao tác với ${d.title}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-60">
                            <DropdownMenuItem
                              onSelect={() => router.push(`/admin/ai/tao?documentId=${d.id}`)}
                            >
                              <Sparkles className="size-4 text-[#7C3AED]" /> Sinh câu hỏi từ tài liệu này
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => router.push(`/admin/ai/yeu-cau`)}>
                              <FileStack className="size-4" /> Xem các yêu cầu sinh
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600 focus:text-red-700"
                              onSelect={() => {
                                setDeleteError(null);
                                setDeleting(d);
                              }}
                            >
                              Xóa tài liệu
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {list.data && list.data.totalElements > 0 && (
          <Pagination
            page={page}
            size={20}
            total={list.data.totalElements}
            totalPages={list.data.totalPages}
            onPage={(p) => update({ page: p })}
          />
        )}
      </div>

      <UploadDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        defaultSubjectId={subjectId}
        onUploaded={(doc) => {
          setJustUploaded(doc.id);
          toast(`Dùng “${doc.title}” để sinh câu hỏi?`, {
            action: {
              label: "Sinh câu hỏi ngay",
              onClick: () => router.push(`/admin/ai/tao?documentId=${doc.id}`),
            },
          });
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xóa tài liệu?"
        description={
          <>
            {deleting && (
              <>
                Tài liệu <b>“{deleting.title}”</b> sẽ bị xóa vĩnh viễn khỏi kho.
              </>
            )}
            {deleteError && (
              <span
                role="alert"
                className="mt-2 block rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700"
              >
                {deleteError}
              </span>
            )}
          </>
        }
        confirmLabel="Xóa tài liệu"
        destructive
        pending={del.isPending}
        onConfirm={() =>
          deleting &&
          del.mutate(deleting.id, {
            onSuccess: () => setDeleting(null),
            onError: (e) => setDeleteError(isApiError(e) ? e.message : "Xóa không thành công."),
          })
        }
      />
    </>
  );
}

function EmptyDocuments({ onUpload }: { onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[#F5F3FF] text-[#7C3AED]">
        <Sparkles className="size-6" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-slate-600">
        Chưa có tài liệu nào. Tải đề cương, bài giảng hoặc đề thi để AI soạn câu hỏi.
      </p>
      <Button size="sm" className="h-9" onClick={onUpload}>
        <Plus /> Tải tài liệu
      </Button>
    </div>
  );
}

function Th({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <th className={cn("px-3 py-2.5 font-semibold tracking-wide uppercase", className)}>{children}</th>;
}
