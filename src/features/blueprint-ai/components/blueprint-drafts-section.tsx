"use client";

import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { relativeTime } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils/cn";
import { useBlueprintDrafts } from "../api";
import { draftStatusLabel } from "../lib";

/** Muc "Ban nhap tu AI" tren trang Ma tran de: ban dang phan tich / cho duyet / loi. An khi khong co ban nao. */
export function BlueprintDraftsSection() {
  const drafts = useBlueprintDrafts(false);
  const rows = drafts.data ?? [];
  if (!rows.length) return null;
  return (
    <section
      aria-labelledby="bp-drafts-title"
      className="mb-5 rounded-lg border border-violet-200 bg-[#FAF8FF] p-4"
    >
      <h2
        id="bp-drafts-title"
        className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-[#7C3AED]"
      >
        <Sparkles className="size-4" aria-hidden /> Bản nháp từ AI ({rows.length})
      </h2>
      <ul className="divide-y divide-violet-100">
        {rows.map((d) => (
          <li key={d.id} className="flex items-center gap-3 py-2 text-[13px]">
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                d.status === "PROCESSING" && "bg-violet-100 text-violet-700",
                d.status === "READY" && "bg-amber-100 text-amber-800",
                d.status === "FAILED" && "bg-red-100 text-red-700",
              )}
            >
              {d.status === "PROCESSING" && <Loader2 className="size-3 animate-spin" aria-hidden />}
              {draftStatusLabel[d.status]}
            </span>
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium text-slate-900">{d.name ?? d.documentTitle}</span>
              <span className="text-slate-500"> · đề “{d.documentTitle}”</span>
            </span>
            {d.status === "READY" && (
              <span className="shrink-0 text-slate-600 tabular-nums">
                {d.questionCount} câu · {d.partCount} phần
                {d.errorCount > 0 && <span className="text-red-600"> · {d.errorCount} lỗi</span>}
              </span>
            )}
            <span className="shrink-0 text-xs text-slate-400">{relativeTime(d.createdAt)}</span>
            <Link
              href={`/admin/ma-tran-de/ban-nhap/${d.id}`}
              className="text-primary shrink-0 font-medium hover:underline"
            >
              Mở
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
