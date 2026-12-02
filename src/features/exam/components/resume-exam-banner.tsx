"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlarmClock, ArrowRight } from "lucide-react";
import { currentPartInfo, examRoomHref, useCurrentExam } from "../api";

export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Dem nguoc toi `deadline` (ISO, gio server), da tru chenh lech dong ho. */
export function useRemaining(deadline: string | null, skewMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [deadline]);
  return deadline ? new Date(deadline).getTime() - (now - skewMs) : null;
}

/** Dai cam tren cung moi trang khi hoc sinh co bai thi chua xong. */
export function ResumeExamBanner() {
  const { data } = useCurrentExam();
  const info = data ? currentPartInfo(data) : null;
  const remaining = useRemaining(info?.deadline ?? null, info?.skewMs ?? 0);
  if (!data || !info) return null;

  const detail =
    remaining !== null
      ? `Phần ${info.part.partNo}, còn ${formatCountdown(remaining)}`
      : `sắp tới Phần ${info.part?.partNo ?? data.currentPart}`;

  return (
    <div role="status" className="bg-[#b45309] text-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <p className="flex items-center gap-2.5 text-[15px] font-semibold">
          <AlarmClock className="size-5 shrink-0" aria-hidden />
          <span>
            Bạn đang có bài thi chưa hoàn thành — <span className="tabular-nums">{detail}</span>
          </span>
        </p>
        <Link
          href={examRoomHref(data.attemptId)}
          className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-1.5 text-sm font-semibold text-[#b45309] hover:bg-orange-50"
        >
          Tiếp tục làm bài
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
