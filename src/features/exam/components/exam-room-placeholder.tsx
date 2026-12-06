"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, FileWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/types";
import { examResultHref, useExamState } from "../api";
import type { Part3Option } from "../types";
import { AttemptStatusBadge } from "./attempt-status-badge";
import { PartWaitingScreen } from "./part-waiting-screen";
import { Part3ChoiceScreen } from "./part3-choice-screen";
import { ExamRunner } from "./runner/exam-runner";

/**
 * Dieu phoi cac trang thai trong phong thi (/phong-thi/[attemptId]):
 * - Phan 3 chua chon to hop -> Part3ChoiceScreen (C7)
 * - Phan hien tai dang PENDING -> PartWaitingScreen (C2)
 * - Phan hien tai dang IN_PROGRESS va co de -> ExamRunner (C3/C4/C5/C6/C8a)
 * - Da nop / tu nop -> chuyen sang trang ket qua
 */
export function ExamRoomPlaceholder() {
  const router = useRouter();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const state = useExamState(id);
  const [chosenPart3, setChosenPart3] = useState<Part3Option | null>(null);

  const data = state.data;
  const finished = data?.status === "SUBMITTED" || data?.status === "AUTO_SUBMITTED";

  useEffect(() => {
    if (finished && data) {
      router.replace(examResultHref(data.attemptId));
    }
  }, [data, finished, router]);

  if (state.isPending) {
    return (
      <main className="min-h-dvh bg-[#e9ecef] p-4">
        <div className="mx-auto space-y-4 border border-[#c8cdd3] bg-white p-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-[460px] w-full" />
        </div>
      </main>
    );
  }

  if (state.isError || !data) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
        <Card className="p-6 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <FileWarning className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Không mở được phòng thi</h1>
          <p className="text-destructive mt-2 text-sm">
            {isApiError(state.error) ? state.error.message : "Không tải được bài thi."}
          </p>
          <div className="mt-6">
            <Button asChild variant="secondary">
              <Link href="/thi-thu">
                <ArrowLeft aria-hidden /> Về sảnh thi thử
              </Link>
            </Button>
          </div>
        </Card>
      </main>
    );
  }

  const currentPart = data.parts.find((p) => p.partNo === data.currentPart);

  if (data.status === "IN_PROGRESS" && currentPart?.status === "PENDING") {
    if (data.part3Options?.length && !chosenPart3) {
      return (
        <Part3ChoiceScreen
          blueprintName={data.blueprintName}
          options={data.part3Options}
          onConfirm={(opt) => setChosenPart3(opt)}
        />
      );
    }

    return (
      <PartWaitingScreen
        key={`${data.attemptId}-${data.currentPart}`}
        state={data}
        chosenPart3={chosenPart3}
      />
    );
  }

  if (data.status === "IN_PROGRESS" && currentPart?.status === "IN_PROGRESS" && data.current) {
    return <ExamRunner key={`${data.attemptId}-${data.currentPart}`} state={data} />;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
      <Card className="p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold">{data.blueprintName}</h1>
          <AttemptStatusBadge status={data.status} />
        </div>
        <p className="text-foreground/75 mt-2 text-sm">
          {finished
            ? "Bài thi đã được ghi nhận. Đang chuyển tới trang kết quả…"
            : "Phiên thi đã đóng."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href="/thi-thu">
              <ArrowLeft aria-hidden /> Về sảnh thi thử
            </Link>
          </Button>
          {finished && (
            <Button asChild>
              <Link href={examResultHref(data.attemptId)}>Xem kết quả</Link>
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
