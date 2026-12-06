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
  /** Phien ban khung bai hoc da theo ("v1"); null/thieu = bai chua chuan hoa. */
  templateVersion?: string | null;
}

export type MaterialType = "TEXT" | "VIDEO" | "PDF" | "LINK";

/** Khoi cua khung bai hoc chuan (learning_materials.section_key); null = hoc lieu tu do kieu cu. */
export type SectionKey =
  "OBJECTIVES" | "KNOWLEDGE" | "METHODS" | "EXAMPLES" | "MISTAKES" | "TIPS" | "REFERENCES";

export interface Material {
  id: number;
  type: MaterialType;
  title: string | null;
  url: string | null;
  /** Markdown (+ cong thuc KaTeX) voi loai TEXT. */
  body: string | null;
  displayOrder: number;
  sectionKey?: SectionKey | null;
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
  templateVersion?: string | null;
  /** Cau tu kiem tra nhanh (cau da duyet trong ngan hang). */
  quickCheckQuestionIds?: number[];
  materials: Material[];
}
