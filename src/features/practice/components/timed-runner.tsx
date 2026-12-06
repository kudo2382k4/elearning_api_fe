"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CloudCheck, CloudOff, LoaderCircle, TimerOff, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { saveTimedAnswers, useAbandonPractice, useCompletePractice } from "../api";
import { formatClock, practiceTitle } from "../config";
import { useQuestionTimer, useServerCountdown } from "../hooks";
import { loadPending, savePending } from "../lib/timed-queue";
import { PracticeErrorCode, type AnswerItem, type OptionLabel, type PracticeState } from "../types";
import { FillInBox, ModeChip, OptionButton, PassageBox, QuestionNavGrid } from "./practice-ui";

type Draft = { chosen: OptionLabel | null; filled: string };
type SaveStatus = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: Date } | { kind: "offline" };

/** C4 — Lam bai che do Tinh gio: nhay cau tu do, tu luu (debounce 1,5s + hang doi IndexedDB), dong ho bam may chu. */
export function TimedRunner({ state }: { state: PracticeState }) {
  const router = useRouter();
  const id = state.practiceId;
  const [index, setIndex] = React.useState(() =>
    Math.max(
      0,
      state.questions.findIndex((q) => !q.answered),
    ),
  );
  const [drafts, setDrafts] = React.useState<Record<number, Draft>>(() =>
    Object.fromEntries(
      state.questions.map((q) => [q.questionId, { chosen: q.chosen, filled: q.filled ?? "" }]),
    ),
  );
  const [status, setStatus] = React.useState<SaveStatus>({ kind: "idle" });
  const [submitOpen, setSubmitOpen] = React.useState(false);
  const [exitOpen, setExitOpen] = React.useState(false);
  const [timeUp, setTimeUp] = React.useState(false);
  const complete = useCompletePractice(id);
  const abandon = useAbandonPractice();

  const q = state.questions[index]!;
  const timer = useQuestionTimer(timeUp ? null : q.questionId, q.timeMs);
  const left = useServerCountdown(state.deadline, state.serverTime);

  // ---- hang doi luu ----
  const pending = React.useRef<Record<number, AnswerItem>>({});
  const inflight = React.useRef(false);
  const debounce = React.useRef<number | null>(null);
  const retryDelay = React.useRef(2000);
  const finished = React.useRef(false);
  const flushRef = React.useRef<() => Promise<boolean>>(async () => true);

  const goResult = React.useCallback(() => router.replace(`/luyen-tap/${id}/ket-qua`), [router, id]);

  const flush = React.useCallback(async (): Promise<boolean> => {
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = null;
    if (inflight.current) return false;
    const batch = { ...pending.current };
    const items = Object.values(batch);
    if (!items.length) return true;
    inflight.current = true;
    setStatus({ kind: "saving" });
    try {
      await saveTimedAnswers(id, items);
      for (const [k, v] of Object.entries(batch))
        if (pending.current[Number(k)] === v) delete pending.current[Number(k)];
      void savePending(id, pending.current);
      retryDelay.current = 2000;
      setStatus({ kind: "saved", at: new Date() });
      inflight.current = false;
      if (Object.keys(pending.current).length) return flushRef.current();
      return true;
    } catch (e) {
      inflight.current = false;
      if (isApiError(e) && (e.code === PracticeErrorCode.FINISHED || e.code === PracticeErrorCode.TIME_UP)) {
        finished.current = true;
        goResult();
        return false;
      }
      setStatus({ kind: "offline" });
      const delay = retryDelay.current;
      retryDelay.current = Math.min(30_000, delay * 2);
      debounce.current = window.setTimeout(() => void flushRef.current(), delay);
      return false;
    }
  }, [id, goResult]);
  React.useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const queue = React.useCallback(
    (questionId: number, draft: Draft, immediate = false) => {
      pending.current[questionId] = {
        questionId,
        chosen: draft.chosen,
        filled: draft.filled.trim() || null,
        timeMs: timer.read(questionId),
      };
      void savePending(id, pending.current);
      if (debounce.current) window.clearTimeout(debounce.current);
      if (immediate) void flush();
      else debounce.current = window.setTimeout(() => void flush(), 1500);
    },
    [id, flush, timer],
  );

  // Khoi phuc hang doi offline sau khi tai lai trang
  React.useEffect(() => {
    let alive = true;
    void loadPending(id).then((saved) => {
      if (!alive || !Object.keys(saved).length) return;
      pending.current = { ...saved, ...pending.current };
      setDrafts((d) => {
        const next = { ...d };
        for (const a of Object.values(saved))
          next[a.questionId] = { chosen: a.chosen ?? null, filled: a.filled ?? "" };
        return next;
      });
      void flush();
    });
    return () => {
      alive = false;
    };
  }, [id, flush]);

  // Luu nong khi roi trang / an tab
  React.useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const draft = drafts[q.questionId] ?? { chosen: null, filled: "" };
  const update = (patch: Partial<Draft>) => {
    if (timeUp) return;
    const next = { ...draft, ...patch };
    setDrafts((d) => ({ ...d, [q.questionId]: next }));
    queue(q.questionId, next);
  };

  const go = (i: number) => {
    if (i === index || i < 0 || i >= state.questions.length) return;
    // luu thoi gian + dap an cau dang roi ngay khi chuyen cau
    queue(q.questionId, draft, true);
    setIndex(i);
  };

  const isAnswered = (i: number) => {
    const d = drafts[state.questions[i]!.questionId];
    return !!(d?.chosen || d?.filled.trim());
  };
  const unanswered = state.questions.map((_, i) => i).filter((i) => !isAnswered(i));

  const submit = async () => {
    finished.current = true;
    queue(q.questionId, draft);
    await flush();
    complete.mutate(undefined, {
      onSuccess: goResult,
      onError: (e) => {
        finished.current = false;
        if (isApiError(e) && e.code === PracticeErrorCode.FINISHED) goResult();
        else toast.error(isApiError(e) ? e.message : "Không nộp được bài, vui lòng thử lại.");
      },
    });
  };

  // Het gio: khoa nhap, gui not hang doi, nop, thong bao roi chuyen ket qua
  const expired = left === 0;
  if (expired && !timeUp) setTimeUp(true);
  React.useEffect(() => {
    if (!timeUp || finished.current) return;
    finished.current = true;
    void (async () => {
      await flush();
      complete.mutate(undefined, { onSettled: () => window.setTimeout(goResult, 2500) });
    })();
  }, [timeUp, flush, complete, goResult]);

  const danger = left != null && left < 60_000;

  return (
    <div className="mx-auto max-w-[760px]">
      <header className="bg-card mb-4 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 shadow-sm sm:px-5">
        <button
          type="button"
          onClick={() => setExitOpen(true)}
          className="text-foreground/80 hover:text-foreground flex items-center gap-1.5 text-sm font-medium"
        >
          <X className="size-4" aria-hidden /> Thoát
        </button>
        <p className="flex min-w-0 flex-1 items-center justify-center gap-2 text-sm font-semibold">
          <span className="truncate">
            Luyện tập: {practiceTitle(id, state.type).replace(/^Theo chuyên đề: /, "")}
          </span>
          <ModeChip mode="TIMED" className="hidden sm:inline-flex" />
        </p>
        <span
          role="timer"
          aria-label={`Thời gian còn lại ${formatClock(left ?? 0)}`}
          className={cn(
            "bg-primary-soft/60 rounded-xl px-4 py-1.5 text-2xl font-bold tabular-nums",
            danger ? "bg-red-50 text-red-600" : "text-primary",
          )}
        >
          {left == null ? "--:--" : formatClock(left)}
        </span>
        <Button onClick={() => setSubmitOpen(true)} disabled={timeUp || complete.isPending}>
          Nộp bài
        </Button>
      </header>

      <div className="mb-4">
        <QuestionNavGrid count={state.questionCount} answered={isAnswered} current={index} onJump={go} />
      </div>

      <section className="bg-card rounded-2xl border p-5 shadow-sm sm:p-7" aria-labelledby="q-title">
        <h2 id="q-title" className="mb-4 text-xl font-bold">
          Câu {index + 1}/{state.questionCount}
        </h2>
        {q.passage && <PassageBox passage={q.passage} />}
        <div className="mb-6 text-[17px] leading-relaxed">
          <Markdown>{q.stem}</Markdown>
        </div>
        {q.type === "MCQ_4" && q.options ? (
          <div className="space-y-3" role="radiogroup" aria-label="Các phương án">
            {q.options.map((o) => (
              <OptionButton
                key={o.label}
                label={o.label}
                content={o.content}
                state={draft.chosen === o.label ? "selected" : "idle"}
                disabled={timeUp}
                onClick={() => update({ chosen: draft.chosen === o.label ? null : o.label })}
              />
            ))}
          </div>
        ) : (
          <FillInBox
            value={draft.filled}
            onChange={(v) => update({ filled: v })}
            disabled={timeUp}
            onEnter={() => go(index + 1)}
          />
        )}
      </section>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => go(index - 1)} disabled={index === 0}>
          <ArrowLeft /> Câu trước
        </Button>
        {index < state.questionCount - 1 ? (
          <Button onClick={() => go(index + 1)}>
            Câu sau <ArrowRight />
          </Button>
        ) : (
          <Button onClick={() => setSubmitOpen(true)} disabled={timeUp}>
            Nộp bài
          </Button>
        )}
      </div>
      <p className="mt-3 flex items-center justify-end gap-1.5 text-xs" aria-live="polite">
        {status.kind === "saving" && (
          <span className="text-muted-foreground flex items-center gap-1">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> Đang lưu…
          </span>
        )}
        {status.kind === "saved" && (
          <span className="text-muted-foreground flex items-center gap-1">
            <CloudCheck className="size-3.5" aria-hidden /> Đã lưu {status.at.toLocaleTimeString("vi-VN")}
          </span>
        )}
        {status.kind === "offline" && (
          <span className="flex items-center gap-1 text-orange-600">
            <CloudOff className="size-3.5" aria-hidden /> Mất kết nối – đang thử lại…
          </span>
        )}
      </p>

      <ConfirmDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title="Nộp bài luyện tập?"
        description={
          unanswered.length ? (
            <span className="text-red-600">Bạn chưa làm câu: {unanswered.map((i) => i + 1).join(", ")}</span>
          ) : (
            "Bạn đã trả lời tất cả các câu. Sau khi nộp sẽ xem được đáp án và lời giải."
          )
        }
        confirmLabel="Nộp bài"
        pending={complete.isPending}
        onConfirm={() => void submit()}
      />

      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent className="max-w-[440px] p-6">
          <DialogTitle className="text-xl">Tạm rời bài luyện?</DialogTitle>
          <DialogDescription className="mt-2">
            Bài làm đã được lưu. Lưu ý: đồng hồ vẫn tiếp tục chạy, hết giờ bài sẽ được nộp tự động.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              Ở lại
            </Button>
            <Button
              onClick={async () => {
                await flush();
                router.push("/luyen-tap");
              }}
            >
              Thoát
            </Button>
          </div>
          <button
            type="button"
            onClick={() =>
              abandon.mutate(id, {
                onSuccess: () => router.push("/luyen-tap"),
                onError: (e) => toast.error(isApiError(e) ? e.message : "Không hủy được lượt."),
              })
            }
            className="text-muted-foreground mt-4 text-xs underline"
          >
            Hủy lượt này
          </button>
        </DialogContent>
      </Dialog>

      <Dialog open={timeUp}>
        <DialogContent hideClose className="max-w-[400px] p-6 text-center">
          <TimerOff className="mx-auto size-10 text-orange-500" aria-hidden />
          <DialogTitle className="mt-3 text-xl">Đã hết giờ</DialogTitle>
          <DialogDescription className="mt-2">
            Bài làm đã được nộp tự động. Đang chuyển sang kết quả…
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
}
