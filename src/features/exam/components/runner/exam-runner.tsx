"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Wifi } from "lucide-react";
import { toast } from "sonner";
import { isApiError } from "@/lib/api/types";
import { examKeys, examResultHref, useSaveAnswers, useSubmitExamPart } from "../../api";
import {
  clearPendingAnswers,
  loadPendingAnswers,
  savePendingAnswers,
} from "../../lib/answer-queue";
import { groupExamQuestions } from "../../lib/group-questions";
import { ExamErrorCode, type ExamState, type SaveAnswerItem } from "../../types";
import { ClusterBlock, type AnswerDraft } from "./cluster-block";
import { EndPartConfirm } from "./end-part-confirm";
import { ExamHeader } from "./exam-header";
import { QuestionNavBar, type NavQuestionItem } from "./question-nav-bar";
import { SingleQuestion } from "./single-question";
import { TimeUpNotice } from "./time-up-notice";

function buildInitialDrafts(state: ExamState): Record<number, AnswerDraft> {
  const map: Record<number, AnswerDraft> = {};
  for (const q of state.current?.questions ?? []) {
    map[q.questionId] = {
      chosen: q.chosen,
      filled: q.filled ?? "",
      flagged: q.flagged,
      timeMs: q.timeMs ?? 0,
    };
  }
  return map;
}

function formatSavedClock(d: Date): string {
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Man hinh lam bai thi chinh (C3 cau don + C4 cau chum + C5 cau dien + C6 ket thuc + C8a het gio).
 */
export function ExamRunner({ state }: { state: ExamState }) {
  const router = useRouter();
  const qc = useQueryClient();
  const saveMutation = useSaveAnswers();
  const submitMutation = useSubmitExamPart();

  const current = state.current!;
  const isLastPart = state.currentPart >= state.partCount;
  const partQuestions = current.questions;

  const [drafts, setDrafts] = useState<Record<number, AnswerDraft>>(() =>
    buildInitialDrafts(state),
  );
  const draftsRef = useRef(drafts);
  useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);

  const dirtyIdsRef = useRef<Set<number>>(new Set());
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(
    () => partQuestions[0]?.questionId ?? null,
  );
  const activeQuestionIdRef = useRef(activeQuestionId);
  useEffect(() => {
    activeQuestionIdRef.current = activeQuestionId;
  }, [activeQuestionId]);

  const [uiMode, setUiMode] = useState<"answering" | "confirming" | "timeup">("answering");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [lastSavedText, setLastSavedText] = useState<string | null>(null);
  const [reconnectedNotice, setReconnectedNotice] = useState(false);

  // Dong ho bam theo deadline + serverTime skew
  const [deadlineMs] = useState<number>(() => {
    const skewMs = Date.now() - new Date(state.serverTime).getTime();
    return new Date(current.deadline).getTime() + skewMs;
  });
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)),
  );
  const timeUpHandledRef = useRef(false);

  // Khoi phuc dap an chua dong bo tu IndexedDB (neu mat mang / tai lai trang)
  useEffect(() => {
    let active = true;
    void loadPendingAnswers(state.attemptId, current.partNo).then((pending) => {
      if (!active || !pending) return;
      const entries = Object.entries(pending);
      if (entries.length === 0) return;

      setDrafts((prev) => {
        const next = { ...prev };
        for (const [qidStr, item] of entries) {
          const qid = Number(qidStr);
          if (!next[qid]) continue;
          next[qid] = {
            chosen: item.chosen,
            filled: item.filled ?? "",
            flagged: item.flagged,
            timeMs: Math.max(next[qid].timeMs, item.timeMs),
          };
          dirtyIdsRef.current.add(qid);
        }
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [state.attemptId, current.partNo]);

  // Cong don thoi gian lam tren cau dang xem (moi giay)
  useEffect(() => {
    if (uiMode !== "answering") return;
    const id = window.setInterval(() => {
      const qid = activeQuestionIdRef.current;
      if (qid == null) return;
      setDrafts((prev) => {
        const cur = prev[qid];
        if (!cur) return prev;
        return { ...prev, [qid]: { ...cur, timeMs: cur.timeMs + 1000 } };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [uiMode]);

  const flushTimerRef = useRef<number | null>(null);

  const flushAnswers = useCallback(async (): Promise<boolean> => {
    const ids = [...dirtyIdsRef.current];
    if (ids.length === 0) return true;

    const snapshot = draftsRef.current;
    const items: SaveAnswerItem[] = ids
      .map((qid) => {
        const d = snapshot[qid];
        if (!d) return null;
        const q = partQuestions.find((x) => x.questionId === qid);
        const filledNorm = d.filled.trim() === "" ? null : d.filled.trim();
        return {
          questionId: qid,
          chosen: q?.type === "MCQ_4" ? d.chosen : null,
          filled: q?.type === "FILL_IN" ? filledNorm : null,
          timeMs: d.timeMs,
          flagged: d.flagged,
        };
      })
      .filter((x): x is SaveAnswerItem => x !== null);

    if (items.length === 0) return true;

    setSaveStatus("saving");
    try {
      await saveMutation.mutateAsync({
        attemptId: state.attemptId,
        payload: { partNo: current.partNo, answers: items.slice(0, 100) },
      });
      for (const item of items.slice(0, 100)) {
        dirtyIdsRef.current.delete(item.questionId);
      }
      if (dirtyIdsRef.current.size === 0) {
        await clearPendingAnswers(state.attemptId, current.partNo);
      }
      setSaveStatus((prev) => {
        if (prev === "offline") {
          setReconnectedNotice(true);
          window.setTimeout(() => setReconnectedNotice(false), 3000);
        }
        return "saved";
      });
      setLastSavedText(formatSavedClock(new Date()));
      return true;
    } catch (e) {
      if (isApiError(e) && e.code === ExamErrorCode.EXAM_PART_DEADLINE_PASSED) {
        setUiMode("timeup");
        return false;
      }
      if (isApiError(e) && e.code === ExamErrorCode.EXAM_PART_INVALID) {
        void qc.invalidateQueries({ queryKey: examKeys.state(state.attemptId) });
        return false;
      }
      setSaveStatus("offline");
      return false;
    }
  }, [current.partNo, partQuestions, qc, saveMutation, state.attemptId]);

  const scheduleSave = useCallback(() => {
    const pendingMap: Record<number, SaveAnswerItem> = {};
    for (const qid of dirtyIdsRef.current) {
      const d = draftsRef.current[qid];
      const q = partQuestions.find((x) => x.questionId === qid);
      if (!d || !q) continue;
      pendingMap[qid] = {
        questionId: qid,
        chosen: q.type === "MCQ_4" ? d.chosen : null,
        filled: q.type === "FILL_IN" ? (d.filled.trim() === "" ? null : d.filled.trim()) : null,
        timeMs: d.timeMs,
        flagged: d.flagged,
      };
    }
    void savePendingAnswers(state.attemptId, current.partNo, pendingMap);

    if (flushTimerRef.current != null) {
      window.clearTimeout(flushTimerRef.current);
    }
    flushTimerRef.current = window.setTimeout(() => {
      void flushAnswers();
    }, 1200);
  }, [current.partNo, flushAnswers, partQuestions, state.attemptId]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current != null) window.clearTimeout(flushTimerRef.current);
    };
  }, []);

  // Thu gui lai khi co mang tro lai
  useEffect(() => {
    const onOnline = () => {
      void flushAnswers();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [flushAnswers]);

  const handleSubmitPart = useCallback(async () => {
    await flushAnswers();
    try {
      const nextState = await submitMutation.mutateAsync({
        attemptId: state.attemptId,
        partNo: current.partNo,
      });
      await clearPendingAnswers(state.attemptId, current.partNo);
      if (nextState.status !== "IN_PROGRESS") {
        router.replace(examResultHref(nextState.attemptId));
      }
    } catch (e) {
      if (isApiError(e) && e.code === ExamErrorCode.EXAM_PART_DEADLINE_PASSED) {
        setUiMode("timeup");
        window.setTimeout(() => {
          void qc.invalidateQueries({ queryKey: examKeys.state(state.attemptId) });
        }, 2000);
      } else {
        toast.error(isApiError(e) ? e.message : "Không thể kết thúc phần thi, vui lòng thử lại.");
      }
    }
  }, [current.partNo, flushAnswers, qc, router, state.attemptId, submitMutation]);

  // Dem nguoc dong ho phan thi + tu nop khi ve 0
  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0 && !timeUpHandledRef.current) {
        timeUpHandledRef.current = true;
        setUiMode("timeup");
        void (async () => {
          await flushAnswers();
          window.setTimeout(() => {
            void handleSubmitPart();
          }, 1800);
        })();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [deadlineMs, flushAnswers, handleSubmitPart]);

  // Thao tac tra loi
  const handleSelectOption = useCallback(
    (questionId: number, label: string | null) => {
      if (uiMode !== "answering") return;
      setDrafts((prev) => {
        const cur = prev[questionId] ?? { chosen: null, filled: "", flagged: false, timeMs: 0 };
        const next = { ...prev, [questionId]: { ...cur, chosen: label } };
        draftsRef.current = next;
        return next;
      });
      dirtyIdsRef.current.add(questionId);
      scheduleSave();
    },
    [scheduleSave, uiMode],
  );

  const handleChangeFill = useCallback(
    (questionId: number, value: string) => {
      if (uiMode !== "answering") return;
      setDrafts((prev) => {
        const cur = prev[questionId] ?? { chosen: null, filled: "", flagged: false, timeMs: 0 };
        const next = { ...prev, [questionId]: { ...cur, filled: value } };
        draftsRef.current = next;
        return next;
      });
      dirtyIdsRef.current.add(questionId);
      scheduleSave();
    },
    [scheduleSave, uiMode],
  );

  const handleToggleFlag = useCallback(
    (questionId: number) => {
      if (uiMode !== "answering") return;
      setDrafts((prev) => {
        const cur = prev[questionId] ?? { chosen: null, filled: "", flagged: false, timeMs: 0 };
        const next = { ...prev, [questionId]: { ...cur, flagged: !cur.flagged } };
        draftsRef.current = next;
        return next;
      });
      dirtyIdsRef.current.add(questionId);
      scheduleSave();
    },
    [scheduleSave, uiMode],
  );

  const handleJump = useCallback(
    (questionId: number, number: number) => {
      setActiveQuestionId(questionId);
      if (uiMode === "confirming") {
        setUiMode("answering");
        window.setTimeout(() => {
          document.getElementById(`cau-${number}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 30);
      } else {
        document.getElementById(`cau-${number}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      void flushAnswers();
    },
    [flushAnswers, uiMode],
  );

  // Phim tat: A/B/C/D chon dap an, F danh dau, Mui ten len/xuong doi cau
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (uiMode !== "answering") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const activeId = activeQuestionIdRef.current;
      if (activeId == null) return;
      const idx = partQuestions.findIndex((q) => q.questionId === activeId);
      if (idx === -1) return;
      const q = partQuestions[idx];

      const key = e.key.toUpperCase();
      if (q.type === "MCQ_4" && (key === "A" || key === "B" || key === "C" || key === "D")) {
        if (q.options?.some((o) => o.label === key)) {
          e.preventDefault();
          handleSelectOption(q.questionId, key);
        }
      } else if (key === "F") {
        e.preventDefault();
        handleToggleFlag(q.questionId);
      } else if (e.key === "ArrowDown" && idx < partQuestions.length - 1) {
        e.preventDefault();
        const next = partQuestions[idx + 1];
        handleJump(next.questionId, next.number);
      } else if (e.key === "ArrowUp" && idx > 0) {
        e.preventDefault();
        const prev = partQuestions[idx - 1];
        handleJump(prev.questionId, prev.number);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleJump, handleSelectOption, handleToggleFlag, partQuestions, uiMode]);

  const segments = useMemo(
    () => groupExamQuestions(partQuestions, current.passages),
    [partQuestions, current.passages],
  );

  const navItems: NavQuestionItem[] = useMemo(
    () =>
      partQuestions.map((q) => {
        const d = drafts[q.questionId];
        const answered =
          q.type === "MCQ_4" ? d?.chosen != null : (d?.filled ?? "").trim().length > 0;
        return {
          questionId: q.questionId,
          number: q.number,
          answered,
          flagged: d?.flagged ?? false,
        };
      }),
    [drafts, partQuestions],
  );

  const unansweredNumbers = useMemo(
    () => navItems.filter((n) => !n.answered).map((n) => n.number),
    [navItems],
  );
  const flaggedNumbers = useMemo(
    () => navItems.filter((n) => n.flagged).map((n) => n.number),
    [navItems],
  );

  return (
    <main className="min-h-dvh bg-[#e9ecef] p-2 sm:p-4">
      <div className="mx-auto flex h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden border border-[#c8cdd3] bg-white sm:h-[calc(100dvh-2rem)]">
        <ExamHeader
          blueprintName={state.blueprintName}
          parts={state.parts}
          currentPart={state.currentPart}
          partTitle={current.title}
          secondsLeft={secondsLeft}
        />

        <QuestionNavBar
          partNo={current.partNo}
          items={navItems}
          activeQuestionId={activeQuestionId}
          onJump={handleJump}
        />

        {saveStatus === "offline" && (
          <div
            role="status"
            className="flex shrink-0 items-center gap-2 border-b border-[#fed7aa] bg-[#fff3e0] px-4 py-1.5 text-[12px] font-medium text-[#9a3412]"
          >
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            Mất kết nối mạng. Bạn vẫn làm bài bình thường, đáp án được giữ trên máy và sẽ tự gửi khi có mạng trở lại.
          </div>
        )}

        {reconnectedNotice && (
          <div
            role="status"
            className="flex shrink-0 items-center gap-2 border-b border-[#bbf7d0] bg-[#ecfdf5] px-4 py-1.5 text-[12px] font-medium text-[#166534]"
          >
            <Wifi className="size-4 shrink-0" aria-hidden />
            Đã kết nối lại – đã đồng bộ đáp án.
          </div>
        )}

        {/* Vung noi dung */}
        {uiMode === "timeup" ? (
          <TimeUpNotice partNo={current.partNo} isLastPart={isLastPart} />
        ) : uiMode === "confirming" ? (
          <EndPartConfirm
            isLastPart={isLastPart}
            unansweredNumbers={unansweredNumbers}
            flaggedNumbers={flaggedNumbers}
            submitting={submitMutation.isPending}
            onConfirm={handleSubmitPart}
            onCancel={() => setUiMode("answering")}
          />
        ) : (
          <div className="flex-1 overflow-y-auto bg-white">
            {segments.map((seg) => {
              if (seg.kind === "cluster") {
                return (
                  <ClusterBlock
                    key={`cluster-${seg.passage.id}`}
                    passage={seg.passage}
                    questions={seg.questions}
                    drafts={drafts}
                    onSelectOption={handleSelectOption}
                    onChangeFill={handleChangeFill}
                    onToggleFlag={handleToggleFlag}
                    onFocusQuestion={setActiveQuestionId}
                  />
                );
              }
              const q = seg.question;
              const d = drafts[q.questionId];
              return (
                <SingleQuestion
                  key={q.questionId}
                  question={q}
                  chosen={d?.chosen ?? null}
                  filled={d?.filled ?? ""}
                  flagged={d?.flagged ?? false}
                  onSelectOption={handleSelectOption}
                  onChangeFill={handleChangeFill}
                  onToggleFlag={handleToggleFlag}
                  onFocusQuestion={setActiveQuestionId}
                />
              );
            })}
          </div>
        )}

        {/* Thanh chan trang */}
        {uiMode === "answering" && (
          <footer className="flex h-12 shrink-0 items-center justify-between border-t border-[#d6d6d6] bg-[#eeeeee] px-4 sm:px-6">
            <p className="text-[12px] text-[#555555]">
              {saveStatus === "saving"
                ? "Đang lưu bài làm…"
                : saveStatus === "offline"
                  ? "Mất kết nối – đáp án đang được lưu tạm trên máy"
                  : lastSavedText
                    ? `Đã lưu lúc ${lastSavedText}`
                    : "Hệ thống tự động lưu bài làm"}
            </p>

            <button
              type="button"
              onClick={() => setUiMode("confirming")}
              className="h-8 cursor-pointer rounded-[3px] bg-[#e06666] px-4 text-[12px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#cc4b4b]"
            >
              {isLastPart ? "NỘP BÀI" : "KẾT THÚC PHẦN THI"}
            </button>
          </footer>
        )}
      </div>
    </main>
  );
}
