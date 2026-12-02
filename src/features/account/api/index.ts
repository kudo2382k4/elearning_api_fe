"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiGet, apiPost } from "@/lib/api/client";
import { useAuthStore } from "@/lib/auth/auth-store";
import type { StudyProfile, StudyProfileUpdate, UserProfile } from "../types";

export const accountKeys = {
  profile: ["account", "profile"] as const,
  study: ["account", "study"] as const,
};

export const fetchProfile = () => apiGet<UserProfile>("/api/v1/profile");

export function useProfile() {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  return useQuery({ queryKey: accountKeys.profile, queryFn: fetchProfile, enabled: authenticated });
}

export function useStudyProfile() {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  return useQuery({
    queryKey: accountKeys.study,
    queryFn: () => apiGet<StudyProfile>("/api/v1/profile/study"),
    enabled: authenticated,
  });
}

function useStudyMutation<TVars>(fn: (vars: TVars) => Promise<StudyProfile>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      qc.setQueryData(accountKeys.study, data);
      // ten va trang thai onboarding hien o ho so chung
      void qc.invalidateQueries({ queryKey: accountKeys.profile });
    },
  });
}

export const useUpdateStudyProfile = () =>
  useStudyMutation((body: StudyProfileUpdate) =>
    api<StudyProfile>({ method: "PATCH", url: "/api/v1/profile/study", data: body }),
  );

export const useCompleteOnboarding = () =>
  useStudyMutation(() => apiPost<StudyProfile>("/api/v1/profile/onboarding/complete"));

export const useSkipOnboarding = () =>
  useStudyMutation(() => apiPost<StudyProfile>("/api/v1/profile/onboarding/skip"));
