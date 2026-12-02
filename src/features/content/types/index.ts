import type { SubjectCode } from "@/config/subjects";

/** GET /api/v1/subjects */
export interface Subject {
  id: number;
  code: SubjectCode;
  name: string;
  examPart: number;
  displayOrder: number;
  isActive: boolean;
}

/** Mot nut cay chuyen de (toi da 3 tang). */
export interface TopicNode {
  id: number;
  name: string;
  level: number;
  grade: number | null;
  displayOrder: number;
  examWeight: number | null;
  isActive: boolean;
  children: TopicNode[];
}

/** GET /api/v1/subjects/{code}/topics */
export interface TopicTree {
  subject: Subject;
  topics: TopicNode[];
}

/** GET /api/v1/topics/{topicId}/lessons */
export interface LessonSummary {
  id: number;
  topicId: number;
  title: string;
  summary: string | null;
  displayOrder: number;
  isActive: boolean;
}

export type MaterialType = "TEXT" | "VIDEO" | "PDF" | "LINK";

export interface Material {
  id: number;
  type: MaterialType;
  title: string | null;
  url: string | null;
  /** Markdown (+ cong thuc KaTeX) voi loai TEXT. */
  body: string | null;
  displayOrder: number;
}

/** GET /api/v1/lessons/{lessonId} */
export interface LessonDetail {
  id: number;
  topicId: number;
  topicName: string;
  title: string;
  summary: string | null;
  displayOrder: number;
  isActive: boolean;
  materials: Material[];
}
