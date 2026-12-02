"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { BlueprintAdmin, BlueprintRequest } from "../types/admin";

const BASE = "/api/v1/admin/exam-blueprints";

export const blueprintAdminKeys = {
  all: ["blueprint-admin"] as const,
  detail: (id: number) => ["blueprint-admin", id] as const,
};

export function useAdminBlueprints() {
  return useQuery({
    queryKey: blueprintAdminKeys.all,
    queryFn: () => apiGet<BlueprintAdmin[]>(BASE),
  });
}

export function useAdminBlueprint(id: number | null) {
  return useQuery({
    queryKey: blueprintAdminKeys.detail(id ?? 0),
    queryFn: () => apiGet<BlueprintAdmin>(`${BASE}/${id}`),
    enabled: !!id,
  });
}

export function useSaveBlueprint(id: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BlueprintRequest) =>
      id ? apiPut<BlueprintAdmin>(`${BASE}/${id}`, body) : apiPost<BlueprintAdmin>(BASE, body),
    onSuccess: (b) => {
      qc.setQueryData(blueprintAdminKeys.detail(b.id), b);
      void qc.invalidateQueries({ queryKey: blueprintAdminKeys.all, exact: true });
      void qc.invalidateQueries({ queryKey: ["exam"] }); // sanh thi cua hoc sinh
    },
  });
}
