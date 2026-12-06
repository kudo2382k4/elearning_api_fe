"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { LessonDetail, LessonSummary, Material, MaterialType, Subject, TopicTree } from "../types";

/** API quan tri noi dung (/api/v1/admin/...) — cay gom ca chuyen de dang an. */
const BASE = "/api/v1/admin";

export const contentAdminKeys = {
  subjects: ["content-admin", "subjects"] as const,
  tree: (code: string) => ["content-admin", "tree", code] as const,
  trees: ["content-admin", "tree"] as const,
  lessons: (topicId: number) => ["content-admin", "lessons", topicId] as const,
  lesson: (id: number) => ["content-admin", "lesson", id] as const,
};

export interface UpdateSubjectRequest {
  name: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateTopicRequest {
  subjectId: number;
  parentId?: number | null;
  name: string;
  grade?: number | null;
  displayOrder?: number | null;
  examWeight?: number | null;
}

export interface UpdateTopicRequest {
  name: string;
  grade: number | null;
  displayOrder: number;
  examWeight: number | null;
  isActive: boolean;
}

/** TopicResponse */
export interface TopicResponse {
  id: number;
  subjectId: number;
  subjectCode: string;
  parentId: number | null;
  name: string;
  level: number;
  grade: number | null;
  displayOrder: number;
  examWeight: number | null;
  isActive: boolean;
}

export interface CreateLessonRequest {
  topicId: number;
  title: string;
  summary?: string | null;
  displayOrder?: number | null;
}

export interface UpdateLessonRequest {
  title: string;
  summary: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface MaterialRequest {
  type: MaterialType;
  title: string;
  url?: string | null;
  body?: string | null;
  displayOrder?: number | null;
}

export const ContentErrorCode = {
  SUBJECT_NOT_FOUND: 2001,
  TOPIC_NOT_FOUND: 2002,
  TOPIC_PARENT_INVALID: 2003,
  TOPIC_MAX_DEPTH: 2004,
  TOPIC_NAME_DUPLICATE: 2005,
  LESSON_NOT_FOUND: 2006,
  MATERIAL_NOT_FOUND: 2007,
  MATERIAL_CONTENT_INVALID: 2008,
} as const;

export function useAdminSubjects() {
  return useQuery({
    queryKey: contentAdminKeys.subjects,
    queryFn: () => apiGet<Subject[]>(`${BASE}/subjects`),
    staleTime: 5 * 60_000,
    select: (list) => [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
  });
}

/** Tra ma mon tu id (cac DTO cau hoi / ngu lieu chi co subjectId). */
export function useSubjectLookup() {
  const subjects = useAdminSubjects();
  const byId = new Map((subjects.data ?? []).map((s) => [s.id, s]));
  return { subjects: subjects.data ?? [], byId, isPending: subjects.isPending };
}

export function useAdminTopicTree(code: string | null | undefined) {
  return useQuery({
    queryKey: contentAdminKeys.tree(code ?? ""),
    queryFn: () => apiGet<TopicTree>(`${BASE}/subjects/${code}/topics`),
    enabled: !!code,
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateSubjectRequest }) =>
      apiPut<Subject>(`${BASE}/subjects/${id}`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contentAdminKeys.subjects });
      void qc.invalidateQueries({ queryKey: ["content"] }); // cay/mon cong khai cua hoc sinh
    },
  });
}

export function useSaveTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      v:
        | { mode: "create"; body: CreateTopicRequest }
        | { mode: "update"; id: number; body: UpdateTopicRequest },
    ) =>
      v.mode === "create"
        ? apiPost<TopicResponse>(`${BASE}/topics`, v.body)
        : apiPut<TopicResponse>(`${BASE}/topics/${v.id}`, v.body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contentAdminKeys.trees });
      void qc.invalidateQueries({ queryKey: ["content"] });
    },
  });
}

export function useAdminLessons(topicId: number | null | undefined) {
  return useQuery({
    queryKey: contentAdminKeys.lessons(topicId ?? 0),
    queryFn: () => apiGet<LessonSummary[]>(`${BASE}/topics/${topicId}/lessons`),
    enabled: !!topicId,
    select: (list) => [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
  });
}

export function useAdminLesson(id: number | null | undefined) {
  return useQuery({
    queryKey: contentAdminKeys.lesson(id ?? 0),
    queryFn: () => apiGet<LessonDetail>(`${BASE}/lessons/${id}`),
    enabled: !!id,
  });
}

function useInvalidateLesson() {
  const qc = useQueryClient();
  return (lessonId?: number, topicId?: number) => {
    if (lessonId) void qc.invalidateQueries({ queryKey: contentAdminKeys.lesson(lessonId) });
    if (topicId) void qc.invalidateQueries({ queryKey: contentAdminKeys.lessons(topicId) });
    void qc.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useCreateLesson() {
  const invalidate = useInvalidateLesson();
  return useMutation({
    mutationFn: (body: CreateLessonRequest) => apiPost<LessonDetail>(`${BASE}/lessons`, body),
    onSuccess: (l) => invalidate(l.id, l.topicId),
  });
}

export function useUpdateLesson(id: number) {
  const qc = useQueryClient();
  const invalidate = useInvalidateLesson();
  return useMutation({
    mutationFn: (body: UpdateLessonRequest) => apiPut<LessonDetail>(`${BASE}/lessons/${id}`, body),
    onSuccess: (l) => {
      qc.setQueryData(contentAdminKeys.lesson(id), l);
      invalidate(undefined, l.topicId);
    },
  });
}

export function useDeleteLesson() {
  const invalidate = useInvalidateLesson();
  return useMutation({
    mutationFn: ({ id }: { id: number; topicId: number }) => apiDelete<null>(`${BASE}/lessons/${id}`),
    onSuccess: (_d, v) => invalidate(undefined, v.topicId),
  });
}

export function useSaveMaterial(lessonId: number) {
  const invalidate = useInvalidateLesson();
  return useMutation({
    mutationFn: (v: { id?: number; body: MaterialRequest }) =>
      v.id
        ? apiPut<Material>(`${BASE}/materials/${v.id}`, v.body)
        : apiPost<Material>(`${BASE}/lessons/${lessonId}/materials`, v.body),
    onSuccess: () => invalidate(lessonId),
  });
}

export function useDeleteMaterial(lessonId: number) {
  const invalidate = useInvalidateLesson();
  return useMutation({
    mutationFn: (id: number) => apiDelete<null>(`${BASE}/materials/${id}`),
    onSuccess: () => invalidate(lessonId),
  });
}
