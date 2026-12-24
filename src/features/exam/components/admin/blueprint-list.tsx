"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Plus, Sparkles } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { BlueprintDraftsSection } from "@/features/blueprint-ai/components/blueprint-drafts-section";
import { CreateBlueprintDialog } from "@/features/blueprint-ai/components/create-blueprint-dialog";
import { useBlueprintDrafts } from "@/features/blueprint-ai/api";
import { useAdminBlueprints } from "../../api/admin";
import { part3Options, type PartDraft } from "../../lib/blueprint-math";
import type { BlueprintAdmin } from "../../types/admin";

export const toDraftParts = (b: BlueprintAdmin): PartDraft[] =>
  b.parts.map((p) => ({
    partNo: p.partNo,
    title: p.title,
    durationMinutes: p.durationMinutes,
    quotas: p.quotas.map((q) => ({
      subjectCode: q.subjectCode,
      kind: q.kind,
      questionType: q.questionType,
      difficulty: q.difficulty,
      quantity: q.quantity,
      clusterSize: q.clusterSize,
    })),
  }));

/** Tong cau mot phan; phan co to hop -> khoang min–max theo to hop. */
export function partCountLabel(p: PartDraft) {
  const opts = part3Options(p);
  if (!opts.length)
    return String(
      p.quotas.reduce(
        (s, q) => s + (q.kind === "CLUSTER" ? (q.quantity ?? 0) * (q.clusterSize ?? 0) : (q.quantity ?? 0)),
        0,
      ),
    );
  const counts = opts.map((o) => o.questionCount);
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  return min === max ? String(min) : `${min}–${max}`;
}

export function BlueprintList() {
  const list = useAdminBlueprints();
  const [fromExam, setFromExam] = React.useState(false);
  // ma tran tao tu de thi -> link ve ban nhap (de tach cau vao ngan hang)
  const drafts = useBlueprintDrafts(true);
  const draftByCode = new Map(
    (drafts.data ?? [])
      .filter((d) => d.status === "APPLIED" && d.appliedBlueprintCode)
      .map((d) => [d.appliedBlueprintCode as string, d.id]),
  );
  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "Quản trị" }, { label: "Ma trận đề" }]}
        title="Ma trận đề thi thử"
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 border-violet-200 text-[#7C3AED]"
              onClick={() => setFromExam(true)}
            >
              <Sparkles /> Tạo từ đề thi
            </Button>
            <Button asChild size="sm" className="h-9">
              <Link href="/admin/ma-tran-de/moi">
                <Plus /> Ma trận mới
              </Link>
            </Button>
          </div>
        }
      />
      <BlueprintDraftsSection />
      <CreateBlueprintDialog open={fromExam} onOpenChange={setFromExam} />
      {list.isPending ? (
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : list.isError ? (
        <p role="alert" className="text-sm text-red-600">
          Không tải được danh sách ma trận.
        </p>
      ) : !list.data?.length ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Chưa có ma trận đề nào.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 2xl:grid-cols-3">
          {list.data.map((b) => {
            const parts = toDraftParts(b);
            const minutes = b.parts.reduce((s, p) => s + p.durationMinutes, 0);
            return (
              <article key={b.id} className="flex flex-col rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-500">{b.code}</p>
                    <h2 className="mt-0.5 text-[15px] font-semibold text-slate-900">{b.name}</h2>
                  </div>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        b.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600",
                      )}
                    >
                      {b.isActive ? "Đang dùng" : "Tạm tắt"}
                    </span>
                    {b.fixed && (
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        Đề cố định
                      </span>
                    )}
                  </span>
                </div>
                {b.description && (
                  <p className="mt-1 line-clamp-2 text-[13px] text-slate-600">{b.description}</p>
                )}
                <p className="mt-3 flex items-center gap-1.5 text-[13px] text-slate-700">
                  <Clock className="size-4 text-slate-400" aria-hidden />
                  {b.parts.length} phần · {minutes} phút · nghỉ {b.breakSeconds} giây
                </p>
                <ul className="mt-3 space-y-1 text-[13px]">
                  {parts.map((p) => (
                    <li
                      key={p.partNo}
                      className="flex justify-between gap-2 rounded bg-slate-50 px-2.5 py-1.5"
                    >
                      <span className="truncate">
                        <span className="font-semibold">Phần {p.partNo}</span> · {p.title}
                      </span>
                      <span className="shrink-0 text-slate-600 tabular-nums">
                        {partCountLabel(p)} câu · {p.durationMinutes}′
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="text-xs text-slate-400">
                    {b.updatedAt ? `Cập nhật ${formatDateTime(b.updatedAt)}` : ""}
                  </span>
                  <span className="flex gap-2">
                    {draftByCode.has(b.code) && (
                      <Button asChild variant="ghost" size="sm" className="h-8 text-[#7C3AED]">
                        <Link href={`/admin/ma-tran-de/ban-nhap/${draftByCode.get(b.code)}`}>
                          <Sparkles /> Đề gốc
                        </Link>
                      </Button>
                    )}
                    <Button asChild variant="secondary" size="sm" className="h-8">
                      <Link href={`/admin/ma-tran-de/${b.id}`}>Sửa</Link>
                    </Button>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
