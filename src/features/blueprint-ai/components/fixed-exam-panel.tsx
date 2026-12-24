"use client";

import * as React from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, ListOrdered, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { errorMessage, useBuildFixedExam, useFixedExamStatus } from "../api";
import type { FixedExamRef } from "../types";

const preview = (refs: FixedExamRef[], max = 12) => {
  const nums = refs.map((r) => r.number);
  return nums.length <= max ? nums.join(", ") : `${nums.slice(0, max).join(", ")}…`;
};

function Bar({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-[12.5px] text-slate-600">
        <span>{label}</span>
        <span className="tabular-nums">
          {value}/{total}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <div className={cn("h-full transition-all", tone)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/**
 * De co dinh (thi nguyen de nhu file goc): theo doi cau da tach / da duyet, lap danh sach theo dung thu tu de goc.
 * Ma tran chi bat duoc khi du cau va tat ca da duyet (backend kiem tra lai khi luu).
 */
export function FixedExamPanel({ draftId }: { draftId: number }) {
  const status = useFixedExamStatus(draftId);
  const build = useBuildFixedExam(draftId);
  const s = status.data;

  return (
    <section
      aria-labelledby="fixed-exam-title"
      className="mt-6 rounded-lg border border-violet-200 bg-violet-50/40 p-4 text-left"
    >
      <h2 id="fixed-exam-title" className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
        <ListOrdered className="size-4 text-[#7C3AED]" aria-hidden /> Đề cố định — thi nguyên đề như file
      </h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
        Học sinh nhận đúng các câu của đề gốc theo thứ tự, không bốc ngẫu nhiên. Cần tách đủ câu vào ngân
        hàng, duyệt hết, rồi lắp đề.
      </p>

      {status.isPending ? (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-slate-500">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Đang kiểm tra…
        </p>
      ) : !s ? (
        <p className="mt-3 text-[13px] text-red-700">{errorMessage(status.error)}</p>
      ) : (
        <>
          <div className="mt-3 space-y-2.5">
            <Bar label="Đã vào ngân hàng" value={s.linked} total={s.total} tone="bg-[#7C3AED]" />
            <Bar label="Đã duyệt" value={s.approved} total={s.total} tone="bg-[#16A34A]" />
          </div>

          {s.missing.length > 0 && (
            <p className="mt-3 text-[12.5px] text-slate-700">
              <b>Chưa có trong ngân hàng ({s.missing.length}):</b> câu {preview(s.missing)} — bấm “Tách câu
              vào ngân hàng”, rồi duyệt và lưu câu ở trang yêu cầu của AI.
            </p>
          )}
          {s.unapproved.length > 0 && (
            <p className="mt-2 text-[12.5px] text-slate-700">
              <b>Chưa duyệt ({s.unapproved.length}):</b> câu {preview(s.unapproved)} ·{" "}
              <Link
                href="/admin/cau-hoi?source=AI_GENERATED&status=DRAFT"
                className="text-primary font-medium hover:underline"
              >
                Duyệt câu trong ngân hàng
              </Link>
            </p>
          )}

          {s.fixed && (
            <div
              className={cn(
                "mt-3 flex items-start gap-2 rounded-md px-3 py-2 text-[12.5px]",
                s.ready ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-900",
              )}
            >
              {s.ready ? (
                <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              ) : (
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <div>
                {s.ready ? (
                  <p>
                    Đề cố định <b className="font-mono">{s.blueprintCode}</b> đã sẵn sàng
                    {s.active
                      ? " và đang mở cho học sinh."
                      : ". Bật “Đang dùng” trong ma trận để mở cho học sinh."}
                  </p>
                ) : (
                  <>
                    <p className="font-medium">Đề cố định đã lắp nhưng chưa bật được:</p>
                    <ul className="mt-0.5 list-disc pl-4">
                      {s.problems.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={!s.canBuild || build.isPending}
              onClick={() =>
                build.mutate(undefined, {
                  onSuccess: (r) =>
                    r.ready
                      ? toast.success("Đã lắp đề cố định, có thể bật cho học sinh")
                      : toast.info("Đã lắp đề cố định; còn câu chưa duyệt nên chưa bật được"),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              {build.isPending ? <Loader2 className="animate-spin" /> : <ListOrdered />}
              {s.fixed ? "Lắp lại đề cố định" : "Lắp đề cố định"}
            </Button>
            {s.fixed && (
              <Button asChild size="sm" variant="secondary">
                <Link href="/admin/ma-tran-de">Mở danh sách ma trận</Link>
              </Button>
            )}
            {!s.canBuild && s.missing.length > 0 && (
              <span className="text-xs text-slate-500">Cần đủ {s.total} câu trong ngân hàng để lắp đề.</span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
