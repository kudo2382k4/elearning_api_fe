"use client";

import { useQueries } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/client";
import { contentAdminKeys, useAdminSubjects } from "@/features/content/api/admin";
import type { Subject, TopicNode, TopicTree } from "@/features/content/types";

export interface TopicEntry {
  id: number;
  name: string;
  level: number;
  isActive: boolean;
  subject: Subject;
  /** Ten cac tang tu goc toi nut, vd ["So hoc va Dai so", "Ham so", "Khao sat ham so"]. */
  path: string[];
  node: TopicNode;
}

/**
 * Chi muc chuyen de cua ca 8 mon (cay quan tri, gom ca chuyen de an) de hien ten tu primaryTopicId
 * va loc / chon chuyen de. Moi cay tai mot lan theo mon va duoc cache.
 */
export function useTopicIndex() {
  const subjects = useAdminSubjects();
  const list = subjects.data ?? [];
  const trees = useQueries({
    queries: list.map((s) => ({
      queryKey: contentAdminKeys.tree(s.code),
      queryFn: () => apiGet<TopicTree>(`/api/v1/admin/subjects/${s.code}/topics`),
      staleTime: 5 * 60_000,
    })),
  });

  const byId = new Map<number, TopicEntry>();
  const bySubject = new Map<number, TopicNode[]>();
  list.forEach((s, i) => {
    const topics = trees[i]?.data?.topics ?? [];
    bySubject.set(s.id, topics);
    const walk = (nodes: TopicNode[], path: string[]) =>
      nodes.forEach((n) => {
        const p = [...path, n.name];
        byId.set(n.id, {
          id: n.id,
          name: n.name,
          level: n.level,
          isActive: n.isActive,
          subject: s,
          path: p,
          node: n,
        });
        walk(n.children ?? [], p);
      });
    walk(topics, []);
  });

  return {
    subjects: list,
    subjectById: new Map(list.map((s) => [s.id, s])),
    byId,
    bySubject,
    isPending: subjects.isPending || trees.some((t) => t.isPending),
  };
}

export type TopicIndex = ReturnType<typeof useTopicIndex>;
