"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import { isApiError, type PageResponse } from "@/lib/api/types";
import { useAuthStore } from "@/lib/auth/auth-store";
import {
  ExamErrorCode,
  type AttemptSummary,
  type Blueprint,
  type ExamResult,
  type ExamState,
  type ReviewQuestion,
  type SaveAnswersPayload,
  type SaveAnswersResponse,
} from "../types";

export const examKeys = {
  blueprints: ["exam", "blueprints"] as const,
  current: ["exam", "current"] as const,
  state: (id: number) => ["exam", "state", id] as const,
  history: (page: number, size: number) => ["exam", "history", page, size] as const,
  result: (id: number) => ["exam", "result", id] as const,
  review: (id: number) => ["exam", "review", id] as const,
};

const useAuthed = () => useAuthStore((s) => s.status === "authenticated");

export function useBlueprints() {
  return useQuery({
    queryKey: examKeys.blueprints,
    queryFn: () => apiGet<Blueprint[]>("/api/v1/exam-blueprints"),
    staleTime: 10 * 60_000,
  });
}

/** Bai thi dang lam; null neu khong co (backend tra 404 + ma 5005). */
export function useCurrentExam() {
  return useQuery({
    queryKey: examKeys.current,
    queryFn: async () => {
      try {
        return await apiGet<ExamState>("/api/v1/exams/current");
      } catch (e) {
        if (isApiError(e) && e.code === ExamErrorCode.NO_OPEN_EXAM) return null;
        throw e;
      }
    },
    enabled: useAuthed(),
    refetchInterval: 60_000,
  });
}

export function useExamState(id: number | null) {
  const authed = useAuthed();
  return useQuery({
    queryKey: examKeys.state(id ?? 0),
    queryFn: () => apiGet<ExamState>(`/api/v1/exams/${id}`),
    enabled: !!id && authed,
  });
}

export function useExamHistory(page: number, size = 10) {
  return useQuery({
    queryKey: examKeys.history(page, size),
    queryFn: () => apiGet<PageResponse<AttemptSummary>>("/api/v1/exams", { page, size }),
    enabled: useAuthed(),
    placeholderData: keepPreviousData,
  });
}

export function useExamResult(id: number | null) {
  const authed = useAuthed();
  return useQuery({
    queryKey: examKeys.result(id ?? 0),
    queryFn: () => apiGet<ExamResult>(`/api/v1/exams/${id}/result`),
    enabled: !!id && authed,
    retry: false,
  });
}

/** Lay ca bai (moi phan, filter ALL) roi loc o client -> co san so luong cho tung bo loc. */
export function useExamReview(id: number | null) {
  const authed = useAuthed();
  return useQuery({
    queryKey: examKeys.review(id ?? 0),
    queryFn: () => apiGet<ReviewQuestion[]>(`/api/v1/exams/${id}/review`, { filter: "ALL" }),
    enabled: !!id && authed,
    retry: false,
  });
}

export function useCreateExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blueprintCode: string) => apiPost<ExamState>("/api/v1/exams", { blueprintCode }),
    onSuccess: (state) => {
      qc.setQueryData(examKeys.current, state);
      qc.setQueryData(examKeys.state(state.attemptId), state);
    },
  });
}

export function useStartExamPart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      attemptId,
      partNo,
      part3Option,
    }: {
      attemptId: number;
      partNo: number;
      part3Option?: string;
    }) =>
      apiPost<ExamState>(
        `/api/v1/exams/${attemptId}/parts/${partNo}/start`,
        part3Option ? { part3Option } : undefined,
      ),
    onSuccess: (state) => {
      qc.setQueryData(examKeys.state(state.attemptId), state);
      qc.setQueryData(examKeys.current, state);
    },
  });
}

export function useSaveAnswers() {
  return useMutation({
    mutationFn: ({ attemptId, payload }: { attemptId: number; payload: SaveAnswersPayload }) =>
      apiPut<SaveAnswersResponse>(`/api/v1/exams/${attemptId}/answers`, payload),
  });
}

export function useSubmitExamPart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ attemptId, partNo }: { attemptId: number; partNo: number }) =>
      apiPost<ExamState>(`/api/v1/exams/${attemptId}/parts/${partNo}/submit`),
    onSuccess: (state) => {
      qc.setQueryData(examKeys.state(state.attemptId), state);
      if (state.status === "IN_PROGRESS") {
        qc.setQueryData(examKeys.current, state);
      } else {
        qc.setQueryData(examKeys.current, null);
        void qc.invalidateQueries({ queryKey: ["exam", "history"] });
      }
    },
  });
}

export function useAbandonExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiPost<null>(`/api/v1/exams/${id}/abandon`),
    onSuccess: () => {
      qc.setQueryData(examKeys.current, null);
      void qc.invalidateQueries({ queryKey: ["exam", "history"] });
    },
  });
}

/** Duong dan phong thi (man lam bai). */
export const examInstructionHref = (blueprintCode: string) =>
  `/phong-thi/huong-dan?blueprint=${encodeURIComponent(blueprintCode)}`;
export const examRoomHref = (attemptId: number) => `/phong-thi/${attemptId}`;
/** Man "Ket qua hoan thanh bai thi" ngay sau khi nop (phong cach phong thi). */
export const examResultHref = (attemptId: number) => `/phong-thi/${attemptId}/ket-qua`;
/** Phan tich ket qua chi tiet trong khu hoc sinh (thoi gian tung phan, buoc tiep theo). */
export const resultHref = (attemptId: number) => `/thi-thu/${attemptId}/ket-qua`;
/** Xem lai bai thi (phong cach phong thi, mo tab moi tu man ket qua). */
export const reviewHref = (attemptId: number) => `/phong-thi/${attemptId}/xem-lai`;

/** Phan dang lam / sap toi + thoi diem het gio, dung cho dai "bai thi do". */
export function currentPartInfo(state: ExamState) {
  const part = state.parts.find((p) => p.partNo === state.currentPart) ?? state.parts[0];
  return {
    part,
    deadline: part?.status === "IN_PROGRESS" ? part.deadline : null,
    /** Chenh lech dong ho client - server (ms), de dem nguoc chinh xac. */
    skewMs: Date.now() - new Date(state.serverTime).getTime(),
  };
}
