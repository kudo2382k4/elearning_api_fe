"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { PageResponse } from "@/lib/api/types";
import { useAuthStore } from "@/lib/auth/auth-store";
import type {
  AnswerItem,
  CreatePracticeRequest,
  PracticeFeedback,
  PracticeState,
  PracticeSummary,
  WrongBookEntry,
} from "../types";

const BASE = "/api/v1/practices";

export const practiceKeys = {
  all: ["practice"] as const,
  history: (page: number, size: number) => ["practice", "history", page, size] as const,
  detail: (id: number) => ["practice", "detail", id] as const,
  wrongBook: (subject: string | null, page: number, size: number) =>
    ["wrong-book", subject ?? "ALL", page, size] as const,
};

const useAuthed = () => useAuthStore((s) => s.status === "authenticated");

export function usePracticeHistory(page = 1, size = 10) {
  return useQuery({
    queryKey: practiceKeys.history(page, size),
    queryFn: () => apiGet<PageResponse<PracticeSummary>>(BASE, { page, size }),
    enabled: useAuthed(),
    placeholderData: keepPreviousData,
  });
}

export const fetchPractice = (id: number) => apiGet<PracticeState>(`${BASE}/${id}`);

export function usePractice(id: number | null | undefined) {
  return useQuery({
    queryKey: practiceKeys.detail(id ?? 0),
    queryFn: () => fetchPractice(id!),
    enabled: useAuthed() && !!id,
    staleTime: 0,
  });
}

export function useCreatePractice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: CreatePracticeRequest) => apiPost<PracticeState>(BASE, req),
    onSuccess: (state) => {
      qc.setQueryData(practiceKeys.detail(state.practiceId), state);
      void qc.invalidateQueries({ queryKey: ["practice", "history"] });
    },
  });
}

/** Che do Hoc: tra loi -> cham ngay. Cap nhat cau trong cache de khoa cau + hien loi giai. */
export function useLearnAnswer(practiceId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (item: AnswerItem) => apiPost<PracticeFeedback>(`${BASE}/${practiceId}/answers`, item),
    onSuccess: (feedback, item) => {
      qc.setQueryData<PracticeState>(practiceKeys.detail(practiceId), (s) =>
        s
          ? {
              ...s,
              answeredCount: s.answeredCount + 1,
              questions: s.questions.map((q) =>
                q.questionId === item.questionId
                  ? {
                      ...q,
                      chosen: item.chosen ?? null,
                      filled: item.filled ?? null,
                      timeMs: item.timeMs,
                      answered: true,
                      feedback,
                    }
                  : q,
              ),
            }
          : s,
      );
    },
  });
}

/** Che do Tinh gio: luu (ghi de) trang thai moi nhat cua nhieu cau. */
export const saveTimedAnswers = (practiceId: number, answers: AnswerItem[]) =>
  apiPut<unknown>(`${BASE}/${practiceId}/answers`, { answers });

/** Sau khi hoan thanh: so lieu nang luc, goi y, tong quan, so cau sai, lich su deu doi. */
export function useInvalidateLearning() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["learning"] });
    void qc.invalidateQueries({ queryKey: ["wrong-book"] });
    void qc.invalidateQueries({ queryKey: ["practice", "history"] });
  };
}

export function useCompletePractice(practiceId: number) {
  const qc = useQueryClient();
  const invalidate = useInvalidateLearning();
  return useMutation({
    mutationFn: () => apiPost<PracticeState>(`${BASE}/${practiceId}/complete`),
    onSuccess: (state) => {
      qc.setQueryData(practiceKeys.detail(practiceId), state);
      invalidate();
    },
  });
}

export function useAbandonPractice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (practiceId: number) => apiPost<PracticeState>(`${BASE}/${practiceId}/abandon`),
    onSuccess: (state) => {
      qc.setQueryData(practiceKeys.detail(state.practiceId), state);
      void qc.invalidateQueries({ queryKey: ["practice", "history"] });
    },
  });
}

export function useWrongBook(subject: string | null, page = 1, size = 10) {
  return useQuery({
    queryKey: practiceKeys.wrongBook(subject, page, size),
    queryFn: () =>
      apiGet<PageResponse<WrongBookEntry>>("/api/v1/wrong-book", {
        ...(subject ? { subject } : {}),
        page,
        size,
      }),
    enabled: useAuthed(),
    placeholderData: keepPreviousData,
  });
}
