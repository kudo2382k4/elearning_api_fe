"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatScore } from "@/lib/utils/format";
import { examRoomHref, resultHref, reviewHref, useExamResult } from "../../api";
import { ExamErrorCode, MAX_SCORE } from "../../types";
import { PaperFrame, SERIF } from "./paper-frame";

const pct = (n: number) => `${Math.round(n)}%`;

/**
 * "KET QUA HOAN THANH BAI THI" — man ngay sau khi nop phan cuoi, giu phong cach phong thi
 * (chu co chan, bang ke vien). Xem lai bai mo o tab khac; phan tich chi tiet o khu hoc sinh.
 */
export function ExamFinishView() {
  const router = useRouter();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const result = useExamResult(id);
  const profile = useProfile();

  const notFinished = isApiError(result.error) && result.error.code === ExamErrorCode.EXAM_NOT_FINISHED;
  useEffect(() => {
    if (notFinished && id) router.replace(examRoomHref(id));
  }, [notFinished, id, router]);

  if (result.isPending || notFinished) {
    return (
      <PaperFrame>
        <div
          className="mx-auto max-w-[1300px] animate-pulse space-y-6 px-4 py-16 sm:px-10"
          aria-busy="true"
          aria-label="Đang tải kết quả"
        >
          <div className="mx-auto h-6 w-72 rounded bg-slate-200" />
          <div className="mx-auto h-5 w-96 max-w-full rounded bg-slate-100" />
          <div className="h-64 rounded bg-slate-100" />
        </div>
      </PaperFrame>
    );
  }

  if (result.isError || !result.data) {
    return (
      <PaperFrame>
        <div className={cn("mx-auto max-w-xl px-4 py-20 text-center", SERIF)}>
          <h1 className="text-xl tracking-wide uppercase">Không xem được kết quả</h1>
          <p className="mt-3 text-[#b42318]">
            {isApiError(result.error) ? result.error.message : "Vui lòng thử lại sau."}
          </p>
          <Link href="/thi-thu" className="mt-6 inline-block text-[#0b3a8a] underline underline-offset-2">
            Về sảnh thi thử
          </Link>
        </div>
      </PaperFrame>
    );
  }

  const r = result.data;
  const delta = r.comparison ? Number(r.comparison.delta) : null;

  return (
    <PaperFrame>
      <section
        className={cn("mx-auto max-w-[1300px] px-4 pt-14 pb-12 text-[#111] sm:px-10 sm:pt-20", SERIF)}
        aria-labelledby="finish-title"
      >
        <h1 id="finish-title" className="text-center text-[20px] tracking-[0.06em] uppercase sm:text-[22px]">
          Kết quả hoàn thành bài thi
        </h1>
        <dl className="mt-6 flex flex-wrap justify-center gap-x-10 gap-y-2 text-[17px] sm:text-[18px]">
          <div className="flex gap-1.5">
            <dt>Họ và tên:</dt>
            <dd>{profile.data?.fullName ?? "…"}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Mã số:</dt>
            <dd className="break-all">{profile.data?.email ?? "…"}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>SBD:</dt>
            <dd>{r.attemptId}</dd>
          </div>
        </dl>

        <p className="mt-10 text-center text-[21px] font-bold">
          Điểm: {formatScore(r.score)}/{MAX_SCORE}
        </p>
        <p className="mt-2 text-center text-[14px] text-[#333] italic">
          Điểm ước lượng theo số câu đúng. Điểm thi thật được quy đổi theo độ khó và độ phân biệt của từng
          câu.
        </p>

        <h2 className="mt-12 text-center text-[19px] tracking-[0.04em] uppercase">Diễn giải chi tiết</h2>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse border border-[#333] text-[16px] sm:text-[17px]">
            <caption className="sr-only">Kết quả từng phần thi</caption>
            <thead>
              <tr className="bg-[#eef2f6]">
                <th scope="col" className="border border-[#333] px-5 py-4 text-left font-bold">
                  Phần thi
                </th>
                <th scope="col" className="w-[11%] border border-[#333] px-3 py-4 text-center font-bold">
                  Số câu
                </th>
                <th scope="col" className="w-[14%] border border-[#333] px-3 py-4 text-center font-bold">
                  Số câu đúng
                </th>
                <th scope="col" className="w-[11%] border border-[#333] px-3 py-4 text-center font-bold">
                  % đạt
                </th>
              </tr>
            </thead>
            <tbody>
              {r.parts.map((p) => (
                <tr key={p.partNo}>
                  <th scope="row" className="border border-[#333] px-5 py-4 text-left font-normal uppercase">
                    {p.title}
                  </th>
                  <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                    {p.questionCount}
                  </td>
                  <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                    {p.correctCount}/{p.questionCount}
                  </td>
                  <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                    {pct(Number(p.percent))}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#eef2f6] font-bold">
                <th scope="row" className="border border-[#333] px-5 py-4 text-left">
                  Tổng
                </th>
                <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                  {r.totalQuestions}
                </td>
                <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                  {r.totalCorrect}/{r.totalQuestions}
                </td>
                <td className="border border-[#333] px-3 py-4 text-center tabular-nums">
                  {pct(Number(r.percent))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-10 space-y-2 text-center text-[17px] sm:text-[18px]">
          <p>Bài làm đã được lưu vào lịch sử thi của bạn.</p>
          <p>Bạn có thể xem lại từng câu kèm đáp án và lời giải chi tiết.</p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5">
          <a
            href={reviewHref(r.attemptId)}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-14 w-full items-center justify-center rounded-[4px] bg-[#0b3a8a] px-7 py-3 text-[17px] font-bold text-white shadow-sm hover:bg-[#082c6a] focus-visible:ring-2 focus-visible:ring-[#0b3a8a] focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto"
          >
            Xem lại bài thi (ở một tab khác)
            <span className="sr-only">, mở trong tab mới</span>
          </a>
          <Link
            href="/bang-dieu-khien"
            className="inline-flex min-h-14 w-full items-center justify-center rounded-[4px] bg-[#0b4cc0] px-7 py-3 text-[17px] font-bold text-white shadow-sm hover:bg-[#093e9e] focus-visible:ring-2 focus-visible:ring-[#0b4cc0] focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto"
          >
            Về trang tổng quan
          </Link>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-x-8 gap-y-3 border-t border-[#cfcfcf] pt-7 text-[17px] sm:flex-row sm:text-[18px]">
          {delta != null && (
            <p className={cn("font-bold", delta >= 0 ? "text-[#1b6b1b]" : "text-[#b42318]")}>
              So với lần thi trước: {delta >= 0 ? "+" : ""}
              {formatScore(delta)} điểm <span aria-hidden>{delta >= 0 ? "▲" : "▼"}</span>
            </p>
          )}
          <Link href={resultHref(r.attemptId)} className="text-[#0b3a8a] hover:underline">
            Xem phân tích nguyên nhân mất điểm <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </PaperFrame>
  );
}
