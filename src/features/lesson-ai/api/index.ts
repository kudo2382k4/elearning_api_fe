"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, apiGet, apiPost, apiPut, http } from "@/lib/api/client";
import { isApiError, type PageResponse } from "@/lib/api/types";
import { isActive } from "@/features/aigen/config";
import type {
  BlockKey,
  CreateLessonJobRequest,
  DraftSource,
  DraftStatus,
  LessonCoverage,
  LessonDraft,
  LessonDraftSummary,
  LessonEstimate,
  LessonJob,
  LessonTemplateInfo,
  QuickCheckQuestion,
  SectionItemInput,
} from "../types";

/** API AI soan / chuan hoa bai hoc (/api/v1/admin/ai/lesson-*), chi ADMIN. */
const BASE = "/api/v1/admin/ai";

export const lessonAiKeys = {
  all: ["lesson-ai"] as const,
  template: (code: string | null) => ["lesson-ai", "template", code] as const,
  coverage: (subjectId: number) => ["lesson-ai", "coverage", subjectId] as const,
  jobs: ["lesson-ai", "jobs"] as const,
  topicJobs: (topicId: number) => ["lesson-ai", "jobs", "topic", topicId] as const,
  job: (id: number) => ["lesson-ai", "jobs", "detail", id] as const,
  drafts: ["lesson-ai", "drafts"] as const,
  draftList: (topicId: number | null, status: DraftStatus | null) =>
    ["lesson-ai", "drafts", "list", topicId, status] as const,
  draft: (id: number) => ["lesson-ai", "drafts", "detail", id] as const,
  sources: (id: number) => ["lesson-ai", "drafts", "sources", id] as const,
  candidates: (id: number) => ["lesson-ai", "drafts", "candidates", id] as const,
  estimate: (kind: string, key: unknown) => ["lesson-ai", "estimate", kind, key] as const,
};

export const errorMessage = (e: unknown, fallback = "Thao tác không thành công, vui lòng thử lại.") =>
  isApiError(e) ? e.message : fallback;

function useVisible() {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const on = () => setVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return visible;
}

// ---------------- khung, do phu ----------------

export function useLessonTemplate(subjectCode: string | null | undefined) {
  return useQuery({
    queryKey: lessonAiKeys.template(subjectCode ?? null),
    queryFn: () =>
      apiGet<LessonTemplateInfo>(
        `${BASE}/lesson-template${subjectCode ? `?subjectCode=${subjectCode}` : ""}`,
      ),
    staleTime: Infinity,
  });
}

export function useLessonCoverage(subjectId: number | null | undefined) {
  return useQuery({
    queryKey: lessonAiKeys.coverage(subjectId ?? 0),
    queryFn: () => apiGet<LessonCoverage>(`${BASE}/lesson-coverage?subjectId=${subjectId}`),
    enabled: !!subjectId,
    staleTime: 30_000,
  });
}

// ---------------- job ----------------

/** Job soan bai cua chuyen de (badge "Dang soan…"); poll khi con job dang chay. */
export function useTopicLessonJobs(topicId: number | null | undefined) {
  const visible = useVisible();
  return useQuery({
    queryKey: lessonAiKeys.topicJobs(topicId ?? 0),
    queryFn: () => apiGet<LessonJob[]>(`${BASE}/lesson-jobs?topicId=${topicId}`),
    enabled: !!topicId,
    refetchInterval: (q) => (visible && q.state.data?.some((j) => isActive(j.status)) ? 4_000 : false),
  });
}

export function useLessonJob(id: number | null | undefined) {
  const visible = useVisible();
  return useQuery({
    queryKey: lessonAiKeys.job(id ?? 0),
    queryFn: () => apiGet<LessonJob>(`${BASE}/lesson-jobs/${id}`),
    enabled: !!id,
    refetchInterval: (q) => (visible && (!q.state.data || isActive(q.state.data.status)) ? 2_500 : false),
  });
}

export function useLessonEstimate(req: CreateLessonJobRequest | null) {
  return useQuery({
    queryKey: lessonAiKeys.estimate("lesson", req),
    queryFn: () => apiPost<LessonEstimate>(`${BASE}/lesson-jobs/estimate`, req),
    enabled: !!req,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 30_000,
  });
}

export function useNormalizeEstimate(kind: "lesson" | "topic", id: number | null) {
  return useQuery({
    queryKey: lessonAiKeys.estimate(kind, id),
    queryFn: () =>
      apiGet<LessonEstimate>(`${BASE}/${kind === "lesson" ? "lessons" : "topics"}/${id}/normalize/estimate`),
    enabled: !!id,
    retry: false,
  });
}

function useInvalidateLessonAi() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: lessonAiKeys.all });
    void qc.invalidateQueries({ queryKey: ["ai", "usage"] });
  };
}

export function useCreateLessonJob() {
  const invalidate = useInvalidateLessonAi();
  return useMutation({
    mutationFn: (req: CreateLessonJobRequest) => apiPost<LessonJob>(`${BASE}/lesson-jobs`, req),
    onSuccess: invalidate,
  });
}

export function useNormalizeLesson() {
  const invalidate = useInvalidateLessonAi();
  return useMutation({
    mutationFn: ({ lessonId, note }: { lessonId: number; note?: string }) =>
      apiPost<LessonJob>(`${BASE}/lessons/${lessonId}/normalize`, { note: note?.trim() || null }),
    onSuccess: invalidate,
  });
}

export function useNormalizeTopic() {
  const invalidate = useInvalidateLessonAi();
  return useMutation({
    mutationFn: (topicId: number) => apiPost<LessonJob[]>(`${BASE}/topics/${topicId}/normalize`),
    onSuccess: invalidate,
  });
}

export function useCancelLessonJob() {
  const invalidate = useInvalidateLessonAi();
  return useMutation({
    mutationFn: (id: number) => apiPost(`${BASE}/jobs/${id}/cancel`),
    onSuccess: () => (invalidate(), toast.success("Đã gửi yêu cầu hủy")),
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useRetryLessonJob() {
  const invalidate = useInvalidateLessonAi();
  return useMutation({
    mutationFn: (id: number) => apiPost(`${BASE}/jobs/${id}/retry`),
    onSuccess: () => (invalidate(), toast.success("Đã xếp hàng chạy lại")),
    onError: (e) => toast.error(errorMessage(e)),
  });
}

// ---------------- ban nhap ----------------

export function useLessonDrafts(topicId: number | null | undefined, status: DraftStatus | null = "READY") {
  return useQuery({
    queryKey: lessonAiKeys.draftList(topicId ?? null, status),
    queryFn: () =>
      apiGet<PageResponse<LessonDraftSummary>>(
        `${BASE}/lesson-drafts?size=100${topicId ? `&topicId=${topicId}` : ""}${status ? `&status=${status}` : ""}`,
      ),
    enabled: topicId !== undefined && topicId !== 0,
    select: (p) => p.items,
  });
}

/** Ban nhap; poll khi co khoi dang duoc soan lai. */
export function useLessonDraft(id: number | null | undefined) {
  const visible = useVisible();
  return useQuery({
    queryKey: lessonAiKeys.draft(id ?? 0),
    queryFn: () => apiGet<LessonDraft>(`${BASE}/lesson-drafts/${id}`),
    enabled: !!id,
    refetchInterval: (q) =>
      visible && q.state.data?.sectionJobs.some((j) => isActive(j.status)) ? 2_500 : false,
  });
}

export function useDraftSources(id: number | null | undefined) {
  return useQuery({
    queryKey: lessonAiKeys.sources(id ?? 0),
    queryFn: () => apiGet<{ sources: DraftSource[] }>(`${BASE}/lesson-drafts/${id}/sources`),
    enabled: !!id,
    staleTime: Infinity,
    select: (r) => r.sources,
  });
}

export function useQuickCheckCandidates(id: number, enabled: boolean) {
  return useQuery({
    queryKey: lessonAiKeys.candidates(id),
    queryFn: () => apiGet<QuickCheckQuestion[]>(`${BASE}/lesson-drafts/${id}/quick-check/candidates`),
    enabled,
  });
}

/** Cac thao tac tren ban nhap: cap nhat cache ban nhap bang ket qua tra ve. */
function useDraftMutation<V>(draftId: number, fn: (v: V) => Promise<LessonDraft>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(lessonAiKeys.draft(draftId), d);
      void qc.invalidateQueries({ queryKey: lessonAiKeys.drafts, refetchType: "none" });
    },
  });
}

export const useUpdateSection = (draftId: number) =>
  useDraftMutation(draftId, ({ key, items }: { key: BlockKey; items: SectionItemInput[] }) =>
    apiPut<LessonDraft>(`${BASE}/lesson-drafts/${draftId}/sections/${key}`, { items }),
  );

export const useReviewSection = (draftId: number) =>
  useDraftMutation(
    draftId,
    ({
      key,
      state,
      acknowledgeWarnings,
    }: {
      key: BlockKey;
      state: "KEPT" | "PENDING";
      acknowledgeWarnings?: boolean;
    }) =>
      apiPost<LessonDraft>(`${BASE}/lesson-drafts/${draftId}/sections/${key}/review`, {
        state,
        acknowledgeWarnings: !!acknowledgeWarnings,
      }),
  );

export const useUpdateDraftTitle = (draftId: number) =>
  useDraftMutation(draftId, (title: string) =>
    apiPut<LessonDraft>(`${BASE}/lesson-drafts/${draftId}/title`, { title }),
  );

export const useUpdateQuickCheck = (draftId: number) =>
  useDraftMutation(draftId, (questionIds: number[]) =>
    apiPut<LessonDraft>(`${BASE}/lesson-drafts/${draftId}/quick-check`, { questionIds }),
  );

export function useRegenerateSection(draftId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, note }: { key: BlockKey; note?: string }) =>
      apiPost<LessonJob>(`${BASE}/lesson-drafts/${draftId}/sections/${key}/regenerate`, {
        note: note?.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: lessonAiKeys.draft(draftId) });
      void qc.invalidateQueries({ queryKey: ["ai", "usage"] });
    },
  });
}

/** Xuat ban / bo / khoi phuc: con anh huong danh sach bai cua khu Kien thuc. */
export function useDraftAction(draftId: number, action: "publish" | "discard" | "restore") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<LessonDraft>(`${BASE}/lesson-drafts/${draftId}/${action}`),
    onSuccess: (d) => {
      qc.setQueryData(lessonAiKeys.draft(draftId), d);
      void qc.invalidateQueries({ queryKey: lessonAiKeys.all });
      void qc.invalidateQueries({ queryKey: ["content-admin"] });
      void qc.invalidateQueries({ queryKey: ["content"] });
    },
  });
}

/** Tep goc cua tai lieu (PDF / anh) -> blob URL de nhung vao trang duyet (can token nen khong dung src truc tiep). */
export function useDocumentFileUrl(documentId: number | null | undefined, enabled: boolean) {
  const q = useQuery({
    queryKey: ["lesson-ai", "file", documentId],
    queryFn: async () => {
      const res = await http.get<Blob>(`${BASE}/documents/${documentId}/file`, { responseType: "blob" });
      return URL.createObjectURL(res.data);
    },
    enabled: !!documentId && enabled,
    staleTime: Infinity,
    gcTime: 10 * 60_000,
  });
  return q;
}

/** Tai anh len Cloudinary (API dung chung /api/v1/files/upload) cho o "[Can hinh]". */
export function useUploadImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<{ publicId: string; secureUrl: string; format: string }>({
        method: "POST",
        url: "/api/v1/files/upload",
        data: form,
        timeout: 60_000,
      });
    },
  });
}
