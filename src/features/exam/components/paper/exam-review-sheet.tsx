"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, ChevronDown, ChevronUp } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { useProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatScore, formatSecondsLong } from "@/lib/utils/format";
import { examRoomHref, useExamResult, useExamReview } from "../../api";
import { ExamErrorCode, MAX_SCORE, type ReviewFilter, type ReviewQuestion } from "../../types";
import { PaperFrame, SERIF } from "./paper-frame";

type Status = "correct" | "wrong" | "blank";

export const questionStatus = (q: ReviewQuestion): Status =>
  !q.answered ? "blank" : q.correct ? "correct" : "wrong";

export const matchesFilter = (q: ReviewQuestion, f: ReviewFilter) =>
  f === "ALL" ||
  (f === "WRONG" && questionStatus(q) === "wrong") ||
  (f === "BLANK" && !q.answered) ||
  (f === "FLAGGED" && q.flagged);

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "WRONG", label: "Câu sai" },
  { value: "BLANK", label: "Câu bỏ trống" },
  { value: "FLAGGED", label: "Câu đã đánh dấu" },
];

const CELL: Record<Status, string> = {
  correct: "bg-[#1f6b29] text-white",
  wrong: "bg-[#c0161b] text-white",
  blank: "bg-[#7a7f78] text-white",
};

const MD =
  "[&_.markdown]:text-[15px] [&_.markdown]:leading-[1.6] [&_.markdown]:text-inherit [&_.markdown]:font-[inherit]";

/**
 * "CHE DO XEM LAI BAI THI" — xem lai tung cau theo phan (phong cach phong thi):
 * tab phan, bo loc (dem so cau), bang so cau ben phai, dap an dung / ban chon, loi giai, thoi gian.
 * "Luu bai lam (PDF)" mo hop thoai in cua trinh duyet (in toan bo phan, mo san loi giai).
 */
export function ExamReviewSheet() {
  const router = useRouter();
  const params = useSearchParams();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const review = useExamReview(id);
  const result = useExamResult(id);
  const profile = useProfile();
  const [filter, setFilter] = useState<ReviewFilter>("ALL");
  const [printing, setPrinting] = useState(false);

  const all = useMemo(() => review.data ?? [], [review.data]);
  const parts = useMemo(() => [...new Set(all.map((q) => q.partNo))].sort((a, b) => a - b), [all]);
  const part = Number(params.get("phan")) || parts[0] || 1;
  const inPart = useMemo(
    () => all.filter((q) => q.partNo === part).sort((a, b) => a.number - b.number),
    [all, part],
  );
  const effective = printing ? "ALL" : filter;
  const shown = inPart.filter((q) => matchesFilter(q, effective));
  const count = (f: ReviewFilter) => inPart.filter((q) => matchesFilter(q, f)).length;
  const correctOf = (p: number) => all.filter((q) => q.partNo === p && q.correct).length;
  const totalOf = (p: number) => all.filter((q) => q.partNo === p).length;

  const notFinished = isApiError(review.error) && review.error.code === ExamErrorCode.EXAM_NOT_FINISHED;
  useEffect(() => {
    if (notFinished && id) router.replace(examRoomHref(id));
  }, [notFinished, id, router]);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const t = window.setTimeout(() => window.print(), 100);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const setPart = (p: number) => {
    setFilter("ALL");
    router.replace(`?phan=${p}`, { scroll: false });
    window.scrollTo({ top: 0 });
  };

  const jumpTo = (n: number) => {
    const go = () => {
      const el = document.getElementById(`cau-${n}`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.focus({ preventScroll: true });
    };
    if (!shown.some((q) => q.number === n)) {
      setFilter("ALL");
      window.setTimeout(go, 60);
    } else go();
  };

  if (review.isPending || notFinished) {
    return (
      <PaperFrame>
        <div className="animate-pulse space-y-4 p-6" aria-busy="true" aria-label="Đang tải bài làm">
          <div className="h-14 rounded bg-slate-200" />
          <div className="h-12 rounded bg-slate-100" />
          <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
            <div className="h-[520px] rounded bg-slate-100" />
            <div className="h-80 rounded bg-slate-100" />
          </div>
        </div>
      </PaperFrame>
    );
  }

  if (review.isError) {
    return (
      <PaperFrame>
        <div className={cn("mx-auto max-w-xl px-4 py-20 text-center", SERIF)}>
          <h1 className="text-xl tracking-wide uppercase">Không xem lại được bài thi</h1>
          <p className="mt-3 text-[#b42318]">
            {isApiError(review.error) ? review.error.message : "Vui lòng thử lại sau."}
          </p>
          <Link
            href="/thi-thu/lich-su"
            className="mt-6 inline-block text-[#0b3a8a] underline underline-offset-2"
          >
            Về lịch sử thi
          </Link>
        </div>
      </PaperFrame>
    );
  }

  const passageShown = new Set<number>();
  const counts = {
    correct: inPart.filter((q) => questionStatus(q) === "correct").length,
    wrong: count("WRONG"),
    blank: count("BLANK"),
    flagged: count("FLAGGED"),
  };

  return (
    <PaperFrame className={cn("flex flex-col text-[#111]", SERIF)}>
      {/* Thanh tieu de */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d6d9dc] bg-[#e5e7ea] px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <h1 className="text-[17px] font-bold tracking-[0.02em] uppercase sm:text-[19px]">
            Kỳ thi đánh giá năng lực (HSA)
          </h1>
          <span className="rounded-[3px] border border-[#cfd3d7] bg-white px-2.5 py-1 text-[12px] tracking-wide uppercase sm:text-[13px]">
            Chế độ xem lại bài thi
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-6">
          <p className="text-[13px] text-[#333]">
            Thí sinh: {profile.data?.fullName ?? "…"} (SBD: {id})
          </p>
          {result.data && (
            <p className="rounded-[4px] border border-[#e1e1e1] bg-white px-4 py-1.5 text-[20px] font-bold text-[#c0161b] tabular-nums">
              Điểm: {formatScore(result.data.score)}/{MAX_SCORE}
            </p>
          )}
        </div>
      </header>

      {/* Tab phan + chu thich */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e6ea] bg-[#eef2f6] px-4 py-3 sm:px-6 print:hidden">
        <div role="tablist" aria-label="Phần thi" className="flex flex-wrap gap-2">
          {parts.map((p) => {
            const active = p === part;
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPart(p)}
                className={cn(
                  "rounded-full px-4 py-2 text-[14px] font-bold tracking-wide uppercase tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-[#0b3a8a] focus-visible:outline-none",
                  active
                    ? "bg-[#d6e2fb] text-[#0b2a6b] shadow-[inset_0_-2px_0_#c0161b]"
                    : "bg-white hover:bg-[#f6f8fb]",
                )}
              >
                Phần {p} · {correctOf(p)}/{totalOf(p)}
              </button>
            );
          })}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#333]" aria-label="Chú thích">
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-[2px] bg-[#1f6b29]" aria-hidden /> Đúng ({counts.correct})
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-[2px] bg-[#c0161b]" aria-hidden /> Sai ({counts.wrong})
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-[2px] bg-[#7a7f78]" aria-hidden /> Bỏ trống ({counts.blank})
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-[2px] border-2 border-[#0b2a6b] bg-white" aria-hidden /> Đã đánh
            dấu ({counts.flagged})
          </li>
        </ul>
      </div>

      <div className="grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] print:block">
        {/* Bang cau hoi: tren mobile nam tren, cuon ngang */}
        <aside className="order-first min-w-0 border-b border-[#e3e6ea] bg-[#f4f5f7] p-4 lg:order-last lg:border-b-0 lg:border-l lg:p-5 print:hidden">
          <div className="lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:flex-col">
            <h2 className="text-[15px] font-bold tracking-wide uppercase">Bảng câu hỏi (Phần {part})</h2>
            <ol className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pt-1 pb-1 lg:grid lg:grid-cols-5 lg:gap-2.5 lg:overflow-y-auto">
              {inPart.map((q) => {
                const s = questionStatus(q);
                return (
                  <li key={q.number}>
                    <button
                      type="button"
                      onClick={() => jumpTo(q.number)}
                      aria-label={`Câu ${q.number}: ${s === "correct" ? "đúng" : s === "wrong" ? "sai" : "bỏ trống"}${q.flagged ? ", đã đánh dấu" : ""}`}
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-[3px] text-[13px] tabular-nums shadow-[inset_0_-2px_0_rgba(0,0,0,0.15)] focus-visible:ring-2 focus-visible:ring-[#0b2a6b] focus-visible:ring-offset-1 focus-visible:outline-none lg:size-[42px]",
                        CELL[s],
                        q.flagged &&
                          "outline-2 outline-offset-[-2px] outline-[#0b2a6b] [outline-style:solid]",
                        !matchesFilter(q, filter) && "opacity-35",
                      )}
                    >
                      {q.number}
                    </button>
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              onClick={() => setPrinting(true)}
              className="mt-5 hidden min-h-11 w-full items-center justify-center rounded-[4px] bg-[#15400f] px-4 text-[15px] font-bold text-white hover:bg-[#0f300b] focus-visible:ring-2 focus-visible:ring-[#15400f] focus-visible:ring-offset-2 focus-visible:outline-none lg:mt-auto lg:flex"
            >
              Lưu bài làm (PDF)
            </button>
          </div>
        </aside>

        {/* Danh sach cau */}
        <div className="min-w-0 p-3 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] bg-[#eef1f4] px-3 py-2.5 sm:px-4 print:hidden">
            <div role="group" aria-label="Lọc câu hỏi" className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-[#333]">Lọc câu hỏi:</span>
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "rounded-[3px] px-3 py-1.5 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-[#15400f] focus-visible:outline-none",
                    filter === f.value ? "bg-[#15400f] text-white" : "bg-white hover:bg-[#f7f7f7]",
                  )}
                >
                  {f.label} ({count(f.value)})
                </button>
              ))}
            </div>
            <p className="text-[13px] text-[#333]" aria-live="polite">
              Hiển thị {shown.length} câu
            </p>
          </div>

          <div className="mt-4 space-y-4 sm:mt-5">
            {shown.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-[#555]">Không có câu nào ở bộ lọc này.</p>
            ) : (
              shown.map((q) => {
                const showPassage = !!q.passageId && !!q.passageContent && !passageShown.has(q.passageId);
                if (q.passageId) passageShown.add(q.passageId);
                return <ReviewItem key={q.number} q={q} showPassage={showPassage} forceOpen={printing} />;
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => setPrinting(true)}
            className="mt-6 flex min-h-11 w-full items-center justify-center rounded-[4px] bg-[#15400f] px-4 text-[15px] font-bold text-white lg:hidden print:hidden"
          >
            Lưu bài làm (PDF)
          </button>
        </div>
      </div>
    </PaperFrame>
  );
}

function ReviewItem({
  q,
  showPassage,
  forceOpen,
}: {
  q: ReviewQuestion;
  showPassage: boolean;
  forceOpen: boolean;
}) {
  const s = questionStatus(q);
  const [open, setOpen] = useState(s === "wrong" && q.type === "FILL_IN");
  const solutionOpen = open || forceOpen;

  return (
    <article
      id={`cau-${q.number}`}
      tabIndex={-1}
      aria-labelledby={`cau-${q.number}-title`}
      className="scroll-mt-4 border-b border-[#eceef1] px-1 pt-3 pb-5 outline-none sm:px-5 print:break-inside-avoid"
    >
      {showPassage && (
        <div className="mb-4 rounded-[3px] border border-[#d5d5ef] bg-[#f3f3fc] px-4 py-3">
          <p className="text-[13px] font-bold tracking-wide text-[#3a3a8c] uppercase">
            {q.passageTitle || "Ngữ liệu chung"}
          </p>
          <div className={cn("mt-2 italic", MD)}>
            <Markdown>{q.passageContent!}</Markdown>
          </div>
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <h3 id={`cau-${q.number}-title`} className="shrink-0 text-[16px] font-bold text-[#1f561c]">
            Câu {q.number}.
          </h3>
          <div className={cn("min-w-0 flex-1 text-[15px] leading-[1.6]", MD)}>
            <Markdown>{q.stem}</Markdown>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 font-sans">
          {s === "blank" && (
            <span className="rounded-[3px] bg-[#eceeef] px-2 py-1 text-[12px] text-[#555]">Bỏ trống</span>
          )}
          {q.flagged && (
            <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#dfe7fb] px-2 py-1 text-[12px] text-[#0b2a6b]">
              <Bookmark className="size-3.5" aria-hidden /> Đã đánh dấu
            </span>
          )}
        </div>
      </div>

      {q.type === "MCQ_4" && q.options ? (
        <ul className="mt-3 space-y-2 sm:pl-2">
          {q.options.map((o) => {
            const isCorrect = o.label === q.correctOption;
            const chosen = o.label === q.chosen;
            const tone = isCorrect ? "correct" : chosen ? "wrong" : "none";
            return (
              <li
                key={o.label}
                className={cn(
                  "flex items-center gap-3 rounded-[3px] px-3 py-2.5",
                  tone === "correct" && "bg-[#ddf7d7]",
                  tone === "wrong" && "bg-[#fdecec]",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full font-sans text-[13px]",
                    tone === "correct"
                      ? "bg-[#1f6b29] text-white"
                      : tone === "wrong"
                        ? "bg-[#f4b8b8] text-[#7a0f12]"
                        : "bg-[#eceeef] text-[#333]",
                  )}
                >
                  {o.label}
                </span>
                <span className={cn("min-w-0 flex-1 text-[15px]", MD)}>
                  <Markdown inline>{o.content}</Markdown>
                </span>
                {isCorrect && chosen && (
                  <span className="shrink-0 text-[14px] font-bold text-[#1f6b29]">✓ Bạn chọn đúng</span>
                )}
                {isCorrect && !chosen && (
                  <span className="shrink-0 text-[14px] font-bold text-[#1f6b29]">✓ Đáp án đúng</span>
                )}
                {!isCorrect && chosen && (
                  <span className="shrink-0 text-[14px] font-bold text-[#c0161b]">✗ Bạn chọn</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 rounded-[3px] bg-[#eef1f4] px-4 py-3.5 text-[15px] font-bold sm:ml-2">
          <span className={s === "correct" ? "text-[#1f6b29]" : "text-[#c0161b]"}>
            Bạn nhập: {q.filled ?? "(bỏ trống)"} {s === "correct" ? "✓" : "✗"}
          </span>
          <span className="mx-3 font-normal text-[#888]" aria-hidden>
            —
          </span>
          <span className="text-[#1f6b29]">Đáp án đúng: {q.answerValue ?? "–"} ✓</span>
        </p>
      )}

      {q.solution && (
        <div className="mt-3 sm:pl-2">
          <button
            type="button"
            aria-expanded={solutionOpen}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[14px] text-[#1f6b29] hover:underline focus-visible:ring-2 focus-visible:ring-[#1f6b29] focus-visible:outline-none print:hidden"
          >
            {solutionOpen ? (
              <ChevronUp className="size-4" aria-hidden />
            ) : (
              <ChevronDown className="size-4" aria-hidden />
            )}
            {solutionOpen ? "Ẩn lời giải" : "Xem lời giải"}
          </button>
          {solutionOpen && (
            <div className="mt-2 rounded-r-[3px] border-l-[3px] border-[#1f6b29] bg-[#f0f3f5] px-4 py-3">
              <p className="text-[14px] font-bold text-[#1f6b29]">Lời giải chi tiết:</p>
              <div className={cn("mt-1 text-[14px]", MD, "[&_.markdown]:text-[14px]")}>
                <Markdown>{q.solution}</Markdown>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 text-[13px] text-[#777] sm:pl-2">
        Thời gian làm câu này: {formatSecondsLong(q.timeMs / 1000)}
      </p>
    </article>
  );
}
