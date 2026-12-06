"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/client";
import { useAuthStore } from "@/lib/auth/auth-store";
import type { LessonDetail, LessonSummary, Subject, TopicNode, TopicTree } from "../types";

/** Cay kien thuc cong khai, backend cache 1 ngay -> FE giu 10 phut. */
const CONTENT_STALE = 10 * 60_000;

export const contentKeys = {
  subjects: ["content", "subjects"] as const,
  tree: (code: string) => ["content", "tree", code] as const,
  lessons: (topicId: number) => ["content", "lessons", topicId] as const,
  lesson: (id: number) => ["content", "lesson", id] as const,
};

export const fetchTopicTree = (code: string) => apiGet<TopicTree>(`/api/v1/subjects/${code}/topics`);

export function useSubjects() {
  return useQuery({
    queryKey: contentKeys.subjects,
    queryFn: () => apiGet<Subject[]>("/api/v1/subjects"),
    staleTime: CONTENT_STALE,
    select: (list) => [...list].sort((a, b) => a.displayOrder - b.displayOrder),
  });
}

export function useTopicTree(code: string | null | undefined) {
  return useQuery({
    queryKey: contentKeys.tree(code ?? ""),
    queryFn: () => fetchTopicTree(code!),
    enabled: !!code,
    staleTime: CONTENT_STALE,
  });
}

export function useLessons(topicId: number | null | undefined) {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  return useQuery({
    queryKey: contentKeys.lessons(topicId ?? 0),
    queryFn: () => apiGet<LessonSummary[]>(`/api/v1/topics/${topicId}/lessons`),
    enabled: !!topicId && authenticated,
    staleTime: CONTENT_STALE,
    select: (list) => [...list].sort((a, b) => a.displayOrder - b.displayOrder),
  });
}

export function useLesson(lessonId: number | null | undefined) {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  return useQuery({
    queryKey: contentKeys.lesson(lessonId ?? 0),
    queryFn: () => apiGet<LessonDetail>(`/api/v1/lessons/${lessonId}`),
    enabled: !!lessonId && authenticated,
    staleTime: CONTENT_STALE,
  });
}

// ---- tien ich tren cay ----

/** Duong di tu goc toi nut (de lam breadcrumb, mo san cac tang cha). */
export function findPath(nodes: TopicNode[], id: number): TopicNode[] | null {
  for (const n of nodes) {
    if (n.id === id) return [n];
    const sub = findPath(n.children ?? [], id);
    if (sub) return [n, ...sub];
  }
  return null;
}

export function flattenTree(nodes: TopicNode[]): TopicNode[] {
  return nodes.flatMap((n) => [n, ...flattenTree(n.children ?? [])]);
}

/** Nut la dau tien (mac dinh chon khi mo mon). */
export function firstLeaf(nodes: TopicNode[]): TopicNode | null {
  const n = nodes[0];
  if (!n) return null;
  return n.children?.length ? firstLeaf(n.children) : n;
}
