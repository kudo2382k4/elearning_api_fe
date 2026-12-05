"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { FormRow, TextArea } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BudgetBar } from "@/features/aigen/components/ai-ui";
import { formatUsd } from "@/features/aigen/config";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useNormalizeEstimate, useNormalizeLesson, useNormalizeTopic } from "../api";
import { AI_PURPLE } from "./lesson-ai-ui";

/**
 * Xac nhan chuan hoa: mot bai (kem ghi chu) hoac ca chuyen de (cac bai chua theo khung).
 * Hien so bai + uoc tinh chi phi; vuot ngan sach con lai thi khong cho chay.
 */
export function NormalizeDialog({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  target: { kind: "lesson"; id: number; title: string } | { kind: "topic"; id: number; title: string };
}) {
  const router = useRouter();
  const estimate = useNormalizeEstimate(target.kind, open ? target.id : null);
  const lesson = useNormalizeLesson();
  const topic = useNormalizeTopic();
  const [note, setNote] = React.useState("");
  const pending = lesson.isPending || topic.isPending;
  const est = estimate.data;
  const nothing = target.kind === "topic" && est?.jobCount === 0;

  const run = () => {
    const done = (msg: string) => (toast.success(msg), onOpenChange(false));
    const fail = (e: unknown) => toast.error(isApiError(e) ? e.message : "Không chuẩn hóa được");
    if (target.kind === "lesson") {
      lesson.mutate(
        { lessonId: target.id, note },
        {
          onSuccess: (job) => {
            done("Đã xếp hàng chuẩn hóa bài học");
            router.push(`/admin/kien-thuc/ban-nhap/moi?job=${job.id}`);
          },
          onError: fail,
        },
      );
    } else {
      topic.mutate(target.id, {
        onSuccess: (jobs) =>
          done(`Đã xếp hàng chuẩn hóa ${jobs.length} bài — bản nháp sẽ hiện ở từng bài khi xong`),
        onError: fail,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !pending && onOpenChange(v)}>
      <DialogContent className="max-w-[520px] rounded-xl p-5">
        <DialogTitle className={cn("flex items-center gap-2 pr-8 text-lg", AI_PURPLE)}>
          <Sparkles className="size-5" aria-hidden />
          {target.kind === "lesson" ? "Chuẩn hóa theo khung" : "Chuẩn hóa tất cả bài chưa chuẩn"}
        </DialogTitle>
        <DialogDescription className="mt-1.5 text-[13.5px] text-slate-600">
          {target.kind === "lesson" ? (
            <>
              AI đọc các học liệu chữ của “{target.title}” và viết lại theo khung 7 khối. Bài cũ giữ nguyên
              tới khi bạn xuất bản bản mới; video, PDF, link được giữ lại ở mục “Tài liệu tham khảo”.
            </>
          ) : (
            <>
              Chuyên đề “{target.title}”: mỗi bài chưa theo khung (có học liệu chữ, chưa có bản nháp) được
              chuẩn hóa thành một bản nháp chờ duyệt. Bài cũ không đổi cho tới khi xuất bản.
            </>
          )}
        </DialogDescription>

        <div className="mt-4 rounded-lg border border-slate-200 p-4">
          {estimate.isPending ? (
            <div className="h-16 animate-pulse rounded bg-slate-100" />
          ) : estimate.isError ? (
            <p role="alert" className="text-[13px] text-red-600">
              {isApiError(estimate.error) ? estimate.error.message : "Không ước tính được chi phí"}
            </p>
          ) : est ? (
            <>
              <div className="mb-3 flex items-baseline justify-between text-[13px]">
                <span className="text-slate-700">
                  {target.kind === "topic" ? (
                    <>
                      <span className="font-semibold tabular-nums">{est.jobCount}</span> bài sẽ được chuẩn hóa
                    </>
                  ) : (
                    "Ước tính chi phí"
                  )}
                </span>
                <span className={cn("text-lg font-bold tabular-nums", AI_PURPLE)}>
                  ~{formatUsd(est.estimatedCostUsd)}
                </span>
              </div>
              <BudgetBar
                spent={est.monthSpentUsd}
                pending={est.pendingUsd}
                current={est.estimatedCostUsd}
                budget={est.budgetUsd}
              />
              {!est.withinBudget && (
                <p role="alert" className="mt-2 text-[13px] text-red-600">
                  Vượt ngân sách AI còn lại của tháng — không thể chạy.
                </p>
              )}
              {nothing && (
                <p className="mt-2 text-[13px] text-slate-600">Chuyên đề không còn bài nào cần chuẩn hóa.</p>
              )}
            </>
          ) : null}
        </div>

        {target.kind === "lesson" && (
          <FormRow id="normalize-note" label="Ghi chú cho AI" className="mt-4" hint="Không bắt buộc.">
            <TextArea
              id="normalize-note"
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </FormRow>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={pending}>
            Hủy
          </Button>
          <Button
            className="bg-[#7C3AED] hover:bg-[#6D28D9]"
            disabled={pending || !est || !est.withinBudget || nothing}
            onClick={run}
          >
            <Sparkles />{" "}
            {pending
              ? "Đang xếp hàng…"
              : target.kind === "topic"
                ? `Chuẩn hóa ${est?.jobCount ?? ""} bài`
                : "Chuẩn hóa"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
