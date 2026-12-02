"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Construction, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/types";
import { resultHref, useAbandonExam, useExamState } from "../api";
import { AttemptStatusBadge } from "./attempt-status-badge";

/**
 * TRANG TAM cho phong thi (man lam bai se lam theo mau UI phong thi o buoc sau).
 * Cho xem trang thai bai va huy bai de khong bi ket khi thu luong thi thu.
 */
export function ExamRoomPlaceholder() {
  const router = useRouter();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const state = useExamState(id);
  const abandon = useAbandonExam();

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
      <Card className="p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <Construction className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Phòng thi đang được xây dựng</h1>
        <p className="text-foreground/75 mt-2 text-[15px]">
          Bài thi đã được tạo trên máy chủ. Màn làm bài sẽ được làm ở bước tiếp theo theo mẫu UI phòng thi.
        </p>
        {state.isPending ? (
          <Skeleton className="mt-6 h-24" />
        ) : state.data ? (
          <div className="bg-background mt-6 space-y-2 rounded-xl p-4 text-sm">
            <p className="flex items-center justify-between gap-3">
              <span className="font-semibold">{state.data.blueprintName}</span>
              <AttemptStatusBadge status={state.data.status} />
            </p>
            <ul className="text-muted-foreground space-y-1">
              {state.data.parts.map((p) => (
                <li key={p.partNo}>
                  Phần {p.partNo}: {p.title} · {p.durationMinutes} phút ·{" "}
                  {p.status === "LOCKED"
                    ? "đã nộp"
                    : p.status === "IN_PROGRESS"
                      ? "đang làm"
                      : "chưa bắt đầu"}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-destructive mt-6 text-sm">
            {isApiError(state.error) ? state.error.message : "Không tải được bài thi."}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button asChild variant="secondary">
            <Link href="/thi-thu">
              <ArrowLeft aria-hidden /> Về sảnh thi thử
            </Link>
          </Button>
          {state.data?.status === "IN_PROGRESS" && (
            <Button
              variant="destructive"
              disabled={abandon.isPending}
              onClick={() =>
                abandon.mutate(state.data!.attemptId, {
                  onSuccess: () => {
                    toast.success("Đã hủy bài thi.");
                    router.replace("/thi-thu");
                  },
                  onError: (e) => toast.error(isApiError(e) ? e.message : "Không hủy được bài thi."),
                })
              }
            >
              <Trash2 aria-hidden /> {abandon.isPending ? "Đang hủy…" : "Hủy bài thi này"}
            </Button>
          )}
          {(state.data?.status === "SUBMITTED" || state.data?.status === "AUTO_SUBMITTED") && (
            <Button asChild>
              <Link href={resultHref(state.data.attemptId)}>Xem kết quả</Link>
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
