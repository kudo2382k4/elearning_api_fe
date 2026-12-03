"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { create } from "zustand";
import { api, apiDelete, apiGet, apiPost } from "@/lib/api/client";
import { isApiError, type PageResponse } from "@/lib/api/types";
import { qbKeys } from "@/features/questionbank/api";
import { isActive } from "../config";
import type {
  CreateJobRequest,
  EstimateResponse,
  GenerationItem,
  JobDetail,
  JobStatus,
  JobSummary,
  SourceDocument,
  UsageResponse,
} from "../types";

const BASE = "/api/v1/admin/ai";

export const aiKeys = {
  all: ["ai"] as const,
  documents: ["ai", "documents"] as const,
  documentList: (subjectId: number | undefined, page: number, size: number) =>
    ["ai", "documents", "list", subjectId ?? null, page, size] as const,
  document: (id: number) => ["ai", "documents", "detail", id] as const,
  jobs: ["ai", "jobs"] as const,
  jobList: (status: JobStatus | undefined, page: number, size: number) =>
    ["ai", "jobs", "list", status ?? null, page, size] as const,
  job: (id: number) => ["ai", "jobs", "detail", id] as const,
  activeCount: ["ai", "jobs", "active-count"] as const,
  estimate: (req: CreateJobRequest | null) => ["ai", "estimate", req] as const,
  usage: (month: string) => ["ai", "usage", month] as const,
};

const errorMessage = (e: unknown, fallback = "Thao tác không thành công, vui lòng thử lại.") =>
  isApiError(e) ? e.message : fallback;

/** Tab dang hien thi? (dung de dung poll khi an tab). */
function useDocumentVisible() {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const on = () => setVisible(document.visibilityState !== "hidden");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return visible;
}

/**
 * Yeu cau vua bam Huy ma may chu van dang chay (backend chi dat co, khong tra ve) -> hien "Dang huy…".
 * Chi co nghia khi job con dang xu ly; xong thi badge hien trang thai that.
 */
export const useCancelling = create<{ ids: number[]; add: (id: number) => void }>((set) => ({
  ids: [],
  add: (id) => set((s) => (s.ids.includes(id) ? s : { ids: [...s.ids, id] })),
}));

// ---------------- Tai lieu ----------------

export function useDocuments(subjectId: number | undefined, page = 1, size = 20) {
  return useQuery({
    queryKey: aiKeys.documentList(subjectId, page, size),
    queryFn: () =>
      apiGet<PageResponse<SourceDocument>>(`${BASE}/documents`, {
        ...(subjectId ? { subjectId } : {}),
        page,
        size,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useDocument(id: number | null | undefined) {
  return useQuery({
    queryKey: aiKeys.document(id ?? 0),
    queryFn: () => apiGet<SourceDocument>(`${BASE}/documents/${id}`),
    enabled: !!id,
  });
}

export interface UploadInput {
  file: File;
  title: string;
  subjectId: number;
  rightsConfirmed: boolean;
}

/** Tai tai lieu (multipart) kem tien do upload 0..100. */
export function useUploadDocument() {
  const qc = useQueryClient();
  const [progress, setProgress] = React.useState(0);
  const mutation = useMutation({
    mutationFn: (input: UploadInput) => {
      const form = new FormData();
      form.append("file", input.file);
      form.append("title", input.title);
      form.append("subjectId", String(input.subjectId));
      form.append("rightsConfirmed", String(input.rightsConfirmed));
      setProgress(0);
      return api<SourceDocument>({
        method: "POST",
        url: `${BASE}/documents`,
        data: form,
        timeout: 120_000,
        onUploadProgress: (e) => setProgress(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      });
    },
    onSuccess: (doc) => {
      qc.setQueryData(aiKeys.document(doc.id), doc);
      void qc.invalidateQueries({ queryKey: aiKeys.documents });
    },
  });
  return { ...mutation, progress };
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete<null>(`${BASE}/documents/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: aiKeys.documents });
      toast.success("Đã xóa tài liệu");
    },
  });
}

// ---------------- Yeu cau sinh ----------------

/** Danh sach yeu cau; tu tai lai moi 5s khi con yeu cau dang xu ly va tab dang hien. */
export function useJobs(status: JobStatus | undefined, page = 1, size = 20) {
  const visible = useDocumentVisible();
  return useQuery({
    queryKey: aiKeys.jobList(status, page, size),
    queryFn: () =>
      apiGet<PageResponse<JobSummary>>(`${BASE}/jobs`, { ...(status ? { status } : {}), page, size }),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (visible && q.state.data?.items.some((j) => isActive(j.status)) ? 5_000 : false),
  });
}

/** So yeu cau dang cho / dang chay (badge sidebar): goi 3 trang thai, size=1. */
export function useActiveJobCount() {
  const visible = useDocumentVisible();
  return useQuery({
    queryKey: aiKeys.activeCount,
    queryFn: async () => {
      const pages = await Promise.all(
        (["QUEUED", "RUNNING", "VALIDATING"] as const).map((s) =>
          apiGet<PageResponse<JobSummary>>(`${BASE}/jobs`, { status: s, page: 1, size: 1 }),
        ),
      );
      return pages.reduce((n, p) => n + p.totalElements, 0);
    },
    staleTime: 10_000,
    refetchInterval: (q) => (visible && (q.state.data ?? 0) > 0 ? 10_000 : 60_000),
  });
}

/** Chi tiet + ket qua; poll 3s toi khi ket thuc. */
export function useJob(id: number | null | undefined) {
  const visible = useDocumentVisible();
  return useQuery({
    queryKey: aiKeys.job(id ?? 0),
    queryFn: () => apiGet<JobDetail>(`${BASE}/jobs/${id}`),
    enabled: !!id,
    refetchInterval: (q) => (visible && q.state.data && isActive(q.state.data.job.status) ? 3_000 : false),
  });
}

/** Uoc tinh chi phi; req = null khi form chua du truong (khong goi). Debounce 500ms do noi goi lo. */
export function useEstimate(req: CreateJobRequest | null) {
  return useQuery({
    queryKey: aiKeys.estimate(req),
    queryFn: () => apiPost<EstimateResponse>(`${BASE}/jobs/estimate`, req),
    enabled: !!req,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 30_000,
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: CreateJobRequest) => apiPost<JobDetail>(`${BASE}/jobs`, req),
    onSuccess: (detail) => {
      qc.setQueryData(aiKeys.job(detail.job.id), detail);
      void qc.invalidateQueries({ queryKey: aiKeys.jobs });
      void qc.invalidateQueries({ queryKey: ["ai", "usage"] });
    },
  });
}

function useJobAction(path: "cancel" | "retry", success: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiPost<JobDetail>(`${BASE}/jobs/${id}/${path}`),
    onSuccess: (detail) => {
      qc.setQueryData(aiKeys.job(detail.job.id), detail);
      void qc.invalidateQueries({ queryKey: aiKeys.jobs });
      toast.success(success);
    },
    onError: (e, id) => {
      toast.error(errorMessage(e));
      void qc.invalidateQueries({ queryKey: aiKeys.job(id) });
      void qc.invalidateQueries({ queryKey: aiKeys.jobs });
    },
  });
}

export const useCancelJob = () => useJobAction("cancel", "Đã gửi yêu cầu hủy");
export const useRetryJob = () => useJobAction("retry", "Đã xếp hàng chạy lại");

/** Giu lai cau bi loai -> tao cau nhap trong ngan hang. */
export function useKeepItem(jobId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => apiPost<GenerationItem>(`${BASE}/jobs/${jobId}/items/${itemId}/accept`),
    onSuccess: (item) => {
      qc.setQueryData<JobDetail>(aiKeys.job(jobId), (d) =>
        d
          ? {
              ...d,
              job: {
                ...d.job,
                acceptedCount: d.job.acceptedCount + 1,
                rejectedCount: Math.max(0, d.job.rejectedCount - 1),
              },
              items: d.items.map((i) => (i.id === item.id ? item : i)),
            }
          : d,
      );
      void qc.invalidateQueries({ queryKey: aiKeys.jobs });
      void qc.invalidateQueries({ queryKey: qbKeys.all });
      toast.success(`Đã đưa câu vào ngân hàng (câu #${item.questionId}) ở trạng thái nháp`);
    },
  });
}

// ---------------- Chi phi ----------------

export function useUsage(month: string) {
  return useQuery({
    queryKey: aiKeys.usage(month),
    queryFn: () => apiGet<UsageResponse>(`${BASE}/usage`, { month }),
    placeholderData: keepPreviousData,
  });
}
