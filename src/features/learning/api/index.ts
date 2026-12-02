"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/client";
import { useAuthStore } from "@/lib/auth/auth-store";
import type { Ability, Breakdown, LearningOverview, Recommendation, SuggestedPractice } from "../types";

export const learningKeys = {
  overview: ["learning", "overview"] as const,
  recommendations: (limit: number) => ["learning", "recommendations", limit] as const,
  abilities: (subject: string | null) => ["learning", "abilities", subject ?? "ALL"] as const,
  breakdown: (subject: string | null, days: number) =>
    ["learning", "breakdown", subject ?? "ALL", days] as const,
};

const useAuthed = () => useAuthStore((s) => s.status === "authenticated");

export function useOverview() {
  return useQuery({
    queryKey: learningKeys.overview,
    queryFn: () => apiGet<LearningOverview>("/api/v1/learning/overview"),
    enabled: useAuthed(),
  });
}

export function useRecommendations(limit = 5) {
  return useQuery({
    queryKey: learningKeys.recommendations(limit),
    queryFn: () => apiGet<Recommendation[]>("/api/v1/learning/recommendations", { limit }),
    enabled: useAuthed(),
  });
}

/** subject null = tat ca mon. */
export function useAbilities(subject: string | null) {
  return useQuery({
    queryKey: learningKeys.abilities(subject),
    queryFn: () => apiGet<Ability[]>("/api/v1/learning/abilities", subject ? { subject } : undefined),
    enabled: useAuthed(),
  });
}

export function useBreakdown(subject: string | null, days: number) {
  return useQuery({
    queryKey: learningKeys.breakdown(subject, days),
    queryFn: () => apiGet<Breakdown>("/api/v1/learning/breakdown", { ...(subject ? { subject } : {}), days }),
    enabled: useAuthed(),
  });
}

/**
 * Duong dan tao luot luyen tap dien san (man luyen tap doc query va goi POST /api/v1/practices).
 * mode: LEARN (xem dap an tung cau) hoac TIMED (bam gio).
 */
export function practiceHref(p: Partial<SuggestedPractice> & { mode?: "LEARN" | "TIMED"; subject?: string }) {
  const q = new URLSearchParams();
  if (p.type) q.set("type", p.type);
  if (p.topicIds?.length) q.set("topicIds", p.topicIds.join(","));
  if (p.subject) q.set("subjectCode", p.subject);
  if (p.count) q.set("count", String(p.count));
  q.set("mode", p.mode ?? "LEARN");
  if (p.difficulties?.length) q.set("difficulties", p.difficulties.join(","));
  return `/luyen-tap/moi?${q}`;
}

/** Luyen 1 chuyen de, 10 cau. */
export const topicPracticeHref = (topicId: number, mode: "LEARN" | "TIMED" = "LEARN", count = 10) =>
  practiceHref({ type: "TOPIC", topicIds: [topicId], count, mode });

/** On so cau sai (loc theo mon neu co). */
export const wrongBookPracticeHref = (subject?: string, count = 10) =>
  practiceHref({ type: "WRONG_BOOK", subject, count, mode: "LEARN" });
