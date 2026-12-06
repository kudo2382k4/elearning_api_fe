"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isApiError } from "@/lib/api/types";
import { useAbandonPractice, useCompletePractice, useLearnAnswer, practiceKeys } from "../api";
import { praiseFor, practiceTitle } from "../config";
import { useQuestionTimer } from "../hooks";
import { PracticeErrorCode, type OptionLabel, type PracticeState } from "../types";
import { useQueryClient } from "@tanstack/react-query";
import {
  FeedbackBanner,
  FillInBox,
  ModeChip,
  OptionButton,
  PassageBox,
  ProgressDots,
  SmallClock,
  SolutionPanel,
  optionState,
} from "./practice-ui";

/** C3 — Lam bai che do Hoc: tra loi -> cham ngay + loi giai -> cau tiep theo. */
export function LearnRunner({ state }: { state: PracticeState }) {
  const router = useRouter();
  const qc = useQueryClient();
  const firstOpen = state.questions.findIndex((q) => !q.feedback);
  const [index, setIndex] = React.useState(firstOpen === -1 ? state.questions.length - 1 : firstOpen);
  const [selected, setSelected] = React.useState<OptionLabel | null>(null);
  const [filled, setFilled] = React.useState("");
  const [exitOpen, setExitOpen] = React.useState(false);
  const [abandonOpen, setAbandonOpen] = React.useState(false);
  const answer = useLearnAnswer(state.practiceId);
  const complete = useCompletePractice(state.practiceId);
  const abandon = useAbandonPractice();

  const q = state.questions[index]!;
  const graded = !!q.feedback;
  const isLast = index === state.questions.length - 1;
  const timer = useQuestionTimer(graded ? null : q.questionId, q.timeMs);
  const correctSoFar = state.questions.filter((x) => x.feedback?.correct).length;

  const canCheck = !graded && (q.type === "MCQ_4" ? !!selected : filled.trim().length > 0);

  const check = () => {
    if (!canCheck || answer.isPending) return;
    answer.mutate(
      {
        questionId: q.questionId,
        ...(q.type === "MCQ_4" ? { chosen: selected } : { filled: filled.trim() }),
        timeMs: timer.read(),
      },
      {
        onError: (e) => {
          if (
            isApiError(e) &&
            (e.code === PracticeErrorCode.FINISHED || e.code === PracticeErrorCode.TIME_UP)
          ) {
            router.replace(`/luyen-tap/${state.practiceId}/ket-qua`);
          } else if (isApiError(e) && e.code === PracticeErrorCode.ALREADY_ANSWERED) {
            void qc.invalidateQueries({ queryKey: practiceKeys.detail(state.practiceId) });
          } else toast.error(isApiError(e) ? e.message : "Không gửi được đáp án, vui lòng thử lại.");
        },
      },
    );
  };

  const next = () => {
    if (!graded) return;
    if (isLast) {
      complete.mutate(undefined, {
        onSuccess: () => router.push(`/luyen-tap/${state.practiceId}/ket-qua`),
        onError: (e) =>
          toast.error(isApiError(e) ? e.message : "Không hoàn thành được lượt, vui lòng thử lại."),
      });
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setFilled("");
  };

  // Phim tat: A–D chon phuong an, Enter = Kiem tra / Cau tiep theo
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (exitOpen || abandonOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      const key = e.key.toUpperCase();
      if (!typing && !graded && q.type === "MCQ_4" && ["A", "B", "C", "D"].includes(key)) {
        setSelected(key as OptionLabel);
      } else if (e.key === "Enter" && !typing) {
        e.preventDefault();
        if (graded) next();
        else check();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="mx-auto max-w-[760px]">
      <header className="bg-card mb-4 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-sm sm:px-5">
        <button
          type="button"
          onClick={() => setExitOpen(true)}
          className="text-foreground/80 hover:text-foreground flex items-center gap-1.5 text-sm font-medium"
        >
          <X className="size-4" aria-hidden /> Thoát
        </button>
        <p className="flex min-w-0 flex-1 items-center justify-center gap-2 text-sm font-semibold">
          <span className="truncate">
            Luyện tập: {practiceTitle(state.practiceId, state.type).replace(/^Theo chuyên đề: /, "")}
          </span>
          <ModeChip mode="LEARN" className="hidden sm:inline-flex" />
        </p>
        <span className="text-sm font-semibold tabular-nums">
          Câu {index + 1}/{state.questionCount}
        </span>
      </header>

      <div className="mb-4">
        <ProgressDots questions={state.questions} current={index} />
      </div>

      <section className="bg-card rounded-2xl border p-5 shadow-sm sm:p-7" aria-labelledby="q-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p id="q-title" className="text-sm font-semibold">
            Câu {index + 1}/{state.questionCount}
          </p>
          {!graded && <SmallClock ms={timer.ms} />}
        </div>

        {q.passage && <PassageBox passage={q.passage} />}
        <div className="mb-6 text-lg leading-relaxed font-medium sm:text-xl">
          <Markdown>{q.stem}</Markdown>
        </div>

        {q.type === "MCQ_4" && q.options ? (
          <div className="space-y-3" role="group" aria-label="Các phương án">
            {q.options.map((o) => (
              <OptionButton
                key={o.label}
                label={o.label}
                content={o.content}
                state={optionState(q, o.label, selected)}
                disabled={graded || answer.isPending}
                onClick={() => setSelected(o.label)}
              />
            ))}
          </div>
        ) : (
          <FillInBox
            value={graded ? (q.filled ?? "") : filled}
            onChange={setFilled}
            disabled={graded || answer.isPending}
            onEnter={check}
            autoFocus
            state={q.feedback ? (q.feedback.correct ? "correct" : "wrong") : "idle"}
          />
        )}

        {q.feedback && (
          <div className="mt-6 space-y-4">
            <FeedbackBanner
              correct={q.feedback.correct}
              praise={praiseFor(correctSoFar)}
              answer={(q.type === "MCQ_4" ? q.feedback.correctOption : q.feedback.answerValue) ?? "—"}
              note={q.feedback.correct ? undefined : "Câu này sẽ vào sổ câu sai khi bạn hoàn thành lượt."}
            />
            <SolutionPanel solution={q.feedback.solution} />
          </div>
        )}

        <div className="mt-6 flex justify-end">
          {graded ? (
            <Button size="lg" onClick={next} disabled={complete.isPending}>
              {isLast ? (complete.isPending ? "Đang chấm…" : "Xem kết quả") : "Câu tiếp theo"} <ArrowRight />
            </Button>
          ) : (
            <Button size="lg" onClick={check} disabled={!canCheck || answer.isPending}>
              {answer.isPending ? "Đang chấm…" : "Kiểm tra"}
            </Button>
          )}
        </div>
      </section>
      <p className="text-muted-foreground mt-3 hidden text-center text-xs lg:block">
        Phím tắt: A–D chọn phương án · Enter để kiểm tra / sang câu tiếp theo
      </p>

      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent className="max-w-[420px] p-6">
          <DialogTitle className="text-xl">Tạm dừng luyện tập?</DialogTitle>
          <DialogDescription className="mt-2">
            Tiến độ đã được lưu, bạn có thể quay lại sau.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              Ở lại
            </Button>
            <Button onClick={() => router.push("/luyen-tap")}>Thoát</Button>
          </div>
          <button
            type="button"
            onClick={() => {
              setExitOpen(false);
              setAbandonOpen(true);
            }}
            className="text-muted-foreground mt-4 text-xs underline"
          >
            Hủy lượt này
          </button>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={abandonOpen}
        onOpenChange={setAbandonOpen}
        title="Hủy lượt luyện tập?"
        description="Các câu đã làm trong lượt này sẽ không được tính vào năng lực và sổ câu sai."
        confirmLabel="Hủy lượt"
        destructive
        pending={abandon.isPending}
        onConfirm={() => abandon.mutate(state.practiceId, { onSuccess: () => router.push("/luyen-tap") })}
      />
    </div>
  );
}
