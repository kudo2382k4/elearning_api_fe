"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CircleCheck, LoaderCircle, OctagonAlert, Sparkles } from "lucide-react";
import { Chip } from "@/components/admin/admin-ui";
import { isActive } from "@/features/aigen/config";
import { cn } from "@/lib/utils/cn";
import { useLessonCoverage, useLessonDrafts, useTopicLessonJobs } from "../api";
import { LESSON_STEPS, TEMPLATE_VERSION, WARNING_LABEL } from "../config";
import type { DraftWarning, LessonDraftSummary, LessonJob } from "../types";

export const AI_PURPLE = "text-[#7C3AED]";
export const AI_SOFT = "bg-[#F5F3FF]";

/** Trang thai bai trong khu Kien thuc. */
export type LessonAiState =
  | { kind: "running"; job: LessonJob }
  | { kind: "draft"; draft: LessonDraftSummary }
  | { kind: "normalized"; version: string }
  | { kind: "plain" };

export function LessonAiBadge({ state, compact = false }: { state: LessonAiState; compact?: boolean }) {
  switch (state.kind) {
    case "running":
      return (
        <Chip className={cn(AI_SOFT, AI_PURPLE)}>
          <LoaderCircle className="size-3 animate-spin" aria-hidden /> Đang soạn…
        </Chip>
      );
    case "draft":
      // compact: nam trong the bai (da la lien ket) -> khong long the <a>
      if (compact)
        return (
          <Chip className={cn(AI_SOFT, AI_PURPLE)}>
            <Sparkles className="size-3" aria-hidden /> Bản nháp AI
          </Chip>
        );
      return (
        <Link
          href={`/admin/kien-thuc/ban-nhap/${state.draft.id}`}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 inline-flex"
        >
          <Chip className={cn(AI_SOFT, AI_PURPLE, "hover:ring-1 hover:ring-violet-300")}>
            <Sparkles className="size-3" aria-hidden /> Có bản nháp AI
          </Chip>
        </Link>
      );
    case "normalized":
      return (
        <Chip className="bg-emerald-50 text-emerald-700">
          <CircleCheck className="size-3" aria-hidden /> Chuẩn khung {state.version}
        </Chip>
      );
    default:
      return <Chip className="bg-slate-100 text-slate-500">Chưa chuẩn hóa</Chip>;
  }
}

/** Gop job dang chay + ban nhap cho duyet cua mot chuyen de theo bai. */
export function useTopicLessonStatus(topicId: number | null | undefined) {
  const jobs = useTopicLessonJobs(topicId);
  const drafts = useLessonDrafts(topicId ?? 0, "READY");
  return React.useMemo(() => {
    const running = (jobs.data ?? []).filter((j) => isActive(j.status) && j.mode !== "SECTION");
    const draftList = drafts.data ?? [];
    const of = (lessonId: number, templateVersion?: string | null): LessonAiState => {
      const job = running.find((j) => j.lessonId === lessonId);
      if (job) return { kind: "running", job };
      const draft = draftList.find((d) => d.lessonId === lessonId);
      if (draft) return { kind: "draft", draft };
      if (templateVersion) return { kind: "normalized", version: templateVersion };
      return { kind: "plain" };
    };
    return {
      of,
      newDrafts: draftList.filter((d) => d.lessonId == null),
      newJobs: running.filter((j) => j.lessonId == null),
      failedJobs: (jobs.data ?? []).filter((j) => j.status === "FAILED" && j.mode !== "SECTION").slice(0, 3),
    };
  }, [jobs.data, drafts.data]);
}

export function WarningPill({ w }: { w: DraftWarning }) {
  const red = w.severity === "RED";
  const Icon = red ? OctagonAlert : AlertTriangle;
  return (
    <span
      className={cn(
        "inline-flex items-start gap-1.5 rounded-md px-2 py-1 text-[12px] leading-snug",
        red
          ? "bg-red-50 text-red-700 ring-1 ring-red-200"
          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      )}
      title={w.message}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold">{WARNING_LABEL[w.code] ?? w.code}</span>
        {w.message ? `: ${w.message}` : ""}
      </span>
    </span>
  );
}

export function WarningList({ warnings, className }: { warnings: DraftWarning[]; className?: string }) {
  if (!warnings.length) return null;
  const sorted = [...warnings].sort((a, b) => Number(b.severity === "RED") - Number(a.severity === "RED"));
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {sorted.map((w, i) => (
        <WarningPill key={i} w={w} />
      ))}
    </div>
  );
}

/** "Toan: 18/42 bai da chuan khung · 6 ban nhap cho duyet". */
export function CoverageBar({ subjectId, subjectName }: { subjectId: number | null; subjectName?: string }) {
  const cov = useLessonCoverage(subjectId);
  if (!subjectId) return null;
  const d = cov.data;
  const pct = d && d.totalLessons ? Math.round((d.normalizedLessons / d.totalLessons) * 100) : 0;
  return (
    <div
      className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-violet-100 bg-gradient-to-r from-[#F5F3FF] to-white px-4 py-2.5"
      aria-live="polite"
    >
      <span className={cn("flex items-center gap-1.5 text-[13px] font-semibold", AI_PURPLE)}>
        <Sparkles className="size-4" aria-hidden /> Khung bài học {TEMPLATE_VERSION}
      </span>
      {cov.isPending ? (
        <span className="h-4 w-56 animate-pulse rounded bg-violet-100" />
      ) : d ? (
        <>
          <span className="text-[13px] text-slate-700">
            <span className="font-semibold">{subjectName}</span>:{" "}
            <span className="font-semibold tabular-nums">
              {d.normalizedLessons}/{d.totalLessons}
            </span>{" "}
            bài đã chuẩn khung
            {d.readyDrafts > 0 && (
              <>
                {" "}
                · <span className={cn("font-semibold", AI_PURPLE)}>{d.readyDrafts} bản nháp chờ duyệt</span>
              </>
            )}
            {d.activeJobs > 0 && <> · {d.activeJobs} bài đang soạn</>}
          </span>
          <span
            className="h-1.5 w-40 overflow-hidden rounded-full bg-violet-100"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tỉ lệ bài đã chuẩn khung"
          >
            <span className="block h-full bg-[#7C3AED]" style={{ width: `${pct}%` }} />
          </span>
        </>
      ) : (
        <span className="text-[13px] text-slate-500">Không tải được độ phủ khung bài học.</span>
      )}
    </div>
  );
}

/** Tien do 7 buoc cua job soan bai / chuan hoa. */
export function LessonJobSteps({ job }: { job: LessonJob }) {
  const done = job.progressDone;
  return (
    <ol className="space-y-2" aria-label="Tiến độ soạn bài">
      {LESSON_STEPS.map((label, i) => {
        const state = i < done ? "done" : i === done && isActive(job.status) ? "doing" : "todo";
        return (
          <li key={label} className="flex items-center gap-2.5 text-[13.5px]">
            {state === "done" ? (
              <CircleCheck className="size-4 text-emerald-600" aria-hidden />
            ) : state === "doing" ? (
              <LoaderCircle className={cn("size-4 animate-spin", AI_PURPLE)} aria-hidden />
            ) : (
              <span className="size-4 rounded-full border-2 border-slate-200" aria-hidden />
            )}
            <span
              className={cn(
                state === "todo" ? "text-slate-400" : "text-slate-800",
                state === "doing" && "font-semibold",
              )}
            >
              {label}
            </span>
            <span className="sr-only">
              {state === "done" ? "xong" : state === "doing" ? "đang chạy" : "chưa chạy"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
