"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import { isApiError } from "@/lib/api/types";
import type {
  BlueprintDraft,
  BlueprintDraftSummary,
  BlueprintEstimate,
  CreateBlueprintJobRequest,
  FixedExamStatus,
  SplitGroup,
  SplitToBankResponse,
  UpdateBlueprintDraftRequest,
} from "../types";

/** API AI phan tich de thi -> ma tran nhap (/api/v1/admin/ai/blueprint-*), chi ADMIN. */
const BASE = "/api/v1/admin/ai";

export const blueprintAiKeys = {
  all: ["blueprint-ai"] as const,
  drafts: (all: boolean) => ["blueprint-ai", "drafts", all] as const,
  draft: (id: number) => ["blueprint-ai", "draft", id] as const,
  estimate: (documentId: number | null) => ["blueprint-ai", "estimate", documentId] as const,
  fixed: (id: number) => ["blueprint-ai", "fixed", id] as const,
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

export function useBlueprintEstimate(documentId: number | null) {
  return useQuery({
    queryKey: blueprintAiKeys.estimate(documentId),
    queryFn: () => apiPost<BlueprintEstimate>(`${BASE}/blueprint-jobs/estimate`, { documentId }),
    enabled: !!documentId,
    staleTime: 30_000,
  });
}

export function useCreateBlueprintJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBlueprintJobRequest) => apiPost<BlueprintDraft>(`${BASE}/blueprint-jobs`, body),
    onSuccess: (d) => {
      qc.setQueryData(blueprintAiKeys.draft(d.id), d);
      void qc.invalidateQueries({ queryKey: ["blueprint-ai", "drafts"] });
      void qc.invalidateQueries({ queryKey: ["ai"] });
    },
  });
}

/** Ban nhap dang mo (PROCESSING / READY / FAILED); tu hoi lai khi con ban dang phan tich. */
export function useBlueprintDrafts(all = false) {
  const visible = useVisible();
  return useQuery({
    queryKey: blueprintAiKeys.drafts(all),
    queryFn: () => apiGet<BlueprintDraftSummary[]>(`${BASE}/blueprint-drafts`, { all }),
    refetchInterval: (q) => (visible && q.state.data?.some((d) => d.status === "PROCESSING") ? 4_000 : false),
  });
}

export function useBlueprintDraft(id: number | null | undefined) {
  const visible = useVisible();
  return useQuery({
    queryKey: blueprintAiKeys.draft(id ?? 0),
    queryFn: () => apiGet<BlueprintDraft>(`${BASE}/blueprint-drafts/${id}`),
    enabled: !!id,
    refetchInterval: (q) => (visible && q.state.data?.status === "PROCESSING" ? 3_000 : false),
  });
}

function useDraftMutation<T>(fn: (v: T) => Promise<BlueprintDraft>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(blueprintAiKeys.draft(d.id), d);
      void qc.invalidateQueries({ queryKey: ["blueprint-ai", "drafts"] });
    },
  });
}

export function useUpdateBlueprintDraft(id: number) {
  return useDraftMutation((body: UpdateBlueprintDraftRequest) =>
    apiPut<BlueprintDraft>(`${BASE}/blueprint-drafts/${id}`, body),
  );
}

export function useMarkDraftApplied() {
  return useDraftMutation(({ id, blueprintCode }: { id: number; blueprintCode: string }) =>
    apiPost<BlueprintDraft>(`${BASE}/blueprint-drafts/${id}/applied`, { blueprintCode }),
  );
}

export function useDiscardBlueprintDraft() {
  return useDraftMutation((id: number) => apiPost<BlueprintDraft>(`${BASE}/blueprint-drafts/${id}/discard`));
}

export function useRetryBlueprintDraft() {
  return useDraftMutation((id: number) => apiPost<BlueprintDraft>(`${BASE}/blueprint-drafts/${id}/retry`));
}

export function useSplitToBank(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (groups: SplitGroup[]) =>
      apiPost<SplitToBankResponse>(`${BASE}/blueprint-drafts/${id}/split-to-bank`, { groups }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ai"] }),
  });
}

/** Tinh trang de co dinh cua ban nhap; hoi lai moi 15 giay khi tab dang mo (admin dang duyet cau o tab khac). */
export function useFixedExamStatus(id: number | null, enabled = true) {
  const visible = useVisible();
  return useQuery({
    queryKey: blueprintAiKeys.fixed(id ?? 0),
    queryFn: () => apiGet<FixedExamStatus>(`${BASE}/blueprint-drafts/${id}/fixed`),
    enabled: !!id && enabled,
    refetchInterval: visible ? 15_000 : false,
  });
}

export function useBuildFixedExam(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<FixedExamStatus>(`${BASE}/blueprint-drafts/${id}/fixed`),
    onSuccess: (data) => {
      qc.setQueryData(blueprintAiKeys.fixed(id), data);
      void qc.invalidateQueries({ queryKey: ["exam"] });
      void qc.invalidateQueries({ queryKey: ["blueprint-admin"] });
    },
  });
}
