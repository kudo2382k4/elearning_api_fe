"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ConfirmDialog,
  EmptyFiltered,
  Pagination,
  relativeTime,
  SmallSelect,
} from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSubjects } from "@/features/content/api/admin";
import { apiGet } from "@/lib/api/client";
import { isApiError, type PageResponse } from "@/lib/api/types";
import { formatDateTime } from "@/lib/utils/format";
import { qbKeys, useDeletePassage, usePassages } from "../../api";
import type { Passage, QuestionSummary } from "../../types";

/** Trich noi dung ngan, bo ky hieu Markdown thuong gap. */
export const excerpt = (md: string, n = 120) => {
  const plain = md
    .replace(/[*_#>`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > n ? `${plain.slice(0, n)}…` : plain;
};

/** So cau trong chum: danh sach ngu lieu khong kem so cau -> dem bang ?passageId=&size=1 cho tung dong. */
function useClusterCounts(passages: Passage[]) {
  const results = useQueries({
    queries: passages.map((p) => ({
      queryKey: [...qbKeys.passages, "count", p.id],
      queryFn: () =>
        apiGet<PageResponse<QuestionSummary>>("/api/v1/admin/questions", {
          passageId: p.id,
          page: 1,
          size: 1,
        }),
      staleTime: 30_000,
    })),
  });
  return new Map(passages.map((p, i) => [p.id, results[i]?.data?.totalElements]));
}

export function PassagesPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const subjectId = Number(sp.get("subjectId")) || undefined;
  const page = Number(sp.get("page")) || 1;
  const size = [20, 50, 100].includes(Number(sp.get("size"))) ? Number(sp.get("size")) : 20;
  const subjects = useAdminSubjects();
  const list = usePassages(subjectId, page, size);
  const items = list.data?.items ?? [];
  const counts = useClusterCounts(items);
  const del = useDeletePassage();
  const [deleting, setDeleting] = React.useState<Passage | null>(null);
  const subjectName = (id: number) => subjects.data?.find((s) => s.id === id)?.name ?? `#${id}`;

  const update = (patch: Record<string, number | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "Quản trị" }, { label: "Ngữ liệu chùm" }]}
        title="Ngữ liệu chùm"
        actions={
          <Button asChild size="sm" className="h-9">
            <Link href="/admin/ngu-lieu/moi">
              <Plus /> Ngữ liệu mới
            </Link>
          </Button>
        }
      />
      <div className="mb-3 w-64">
        <SmallSelect
          aria-label="Lọc theo môn"
          value={subjectId ?? ""}
          onChange={(e) => update({ subjectId: Number(e.target.value) || undefined })}
        >
          <option value="">Tất cả môn</option>
          {(subjects.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </SmallSelect>
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full table-fixed border-collapse text-[13px]">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr className="border-b border-slate-200">
              <th scope="col" className="w-16 px-3 py-2.5">
                ID
              </th>
              <th scope="col" className="w-64 px-3 py-2.5">
                Tiêu đề
              </th>
              <th scope="col" className="w-36 px-3 py-2.5">
                Môn
              </th>
              <th scope="col" className="px-3 py-2.5">
                Trích nội dung
              </th>
              <th scope="col" className="w-24 px-3 py-2.5 text-center">
                Số câu
              </th>
              <th scope="col" className="w-28 px-3 py-2.5">
                Cập nhật
              </th>
              <th scope="col" className="w-10 px-1 py-2.5">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.isPending
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-3 py-2">
                      <Skeleton className="h-6" />
                    </td>
                  </tr>
                ))
              : items.map((p) => {
                  const count = counts.get(p.id);
                  return (
                    <tr
                      key={p.id}
                      className="h-11 cursor-pointer border-b border-slate-100 hover:bg-[#F8FAFC]"
                      onClick={() => router.push(`/admin/ngu-lieu/${p.id}`)}
                    >
                      <td className="px-3 font-mono text-xs text-slate-500">#{p.id}</td>
                      <td className="truncate px-3 font-medium text-slate-900">
                        <Link
                          href={`/admin/ngu-lieu/${p.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-primary hover:underline"
                        >
                          {p.title ?? <span className="text-slate-400 italic">(không tiêu đề)</span>}
                        </Link>
                      </td>
                      <td className="truncate px-3 text-slate-700">{subjectName(p.subjectId)}</td>
                      <td className="truncate px-3 text-slate-600">{excerpt(p.content)}</td>
                      <td className="px-3 text-center tabular-nums">{count == null ? "…" : count}</td>
                      <td className="px-3 text-xs text-slate-500" title={formatDateTime(p.updatedAt)}>
                        {relativeTime(p.updatedAt)}
                      </td>
                      <td className="px-1" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`Thao tác ngữ liệu #${p.id}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-200"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 text-[13px]">
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/ngu-lieu/${p.id}`}>Sửa</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={count !== 0}
                              onSelect={() => setDeleting(p)}
                              className="text-red-600 focus:text-red-700"
                            >
                              Xóa {count ? "(đang có câu)" : ""}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {!list.isPending && items.length === 0 && (
          <EmptyFiltered
            message={subjectId ? "Môn này chưa có ngữ liệu" : "Chưa có ngữ liệu nào"}
            onClear={subjectId ? () => update({ subjectId: undefined }) : undefined}
          />
        )}
        {list.data && list.data.totalElements > 0 && (
          <Pagination
            page={list.data.page}
            size={list.data.size}
            total={list.data.totalElements}
            totalPages={list.data.totalPages}
            onPage={(pg) => update({ page: pg, subjectId })}
            onSize={(s) => update({ size: s, subjectId })}
          />
        )}
      </div>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Xóa ngữ liệu #${deleting?.id ?? ""}?`}
        description="Ngữ liệu chưa có câu nào sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa"
        destructive
        pending={del.isPending}
        onConfirm={() =>
          deleting &&
          del.mutate(deleting.id, {
            onSuccess: () => (toast.success("Đã xóa ngữ liệu"), setDeleting(null)),
            onError: (e) => toast.error(isApiError(e) ? e.message : "Không xóa được"),
          })
        }
      />
    </>
  );
}
