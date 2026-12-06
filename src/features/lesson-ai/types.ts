import type { JobStatus } from "@/features/aigen/types";

/** Khoi cua ban nhap theo khung (SUMMARY + 7 khoi). */
export type BlockKey =
  "SUMMARY" | "OBJECTIVES" | "KNOWLEDGE" | "METHODS" | "EXAMPLES" | "MISTAKES" | "TIPS" | "QUICK_CHECK";

export type SubjectGroup = "STEM" | "SOCIAL" | "LANGUAGE";
export type DraftStatus = "READY" | "PUBLISHED" | "DISCARDED" | "REVERTED";
export type LessonJobMode = "LESSON" | "NORMALIZE" | "SECTION";
export type ReviewState = "KEPT" | "EDITED";
export type ExampleLevel = "RECOGNITION" | "COMPREHENSION" | "APPLICATION" | "HIGH_APPLICATION";

/** severity RED phai xu ly hoac xac nhan "Da xem" truoc khi giu khoi. */
export interface DraftWarning {
  severity: "RED" | "YELLOW";
  code: string;
  message: string;
}

export interface DraftItem {
  heading: string;
  content: string;
  level: ExampleLevel | "";
  solution: string;
  answer: string;
  /** Thu tu tai lieu nguon (1..3); 0 = khong co trich nguon. */
  sourceDoc: number;
  /** Trang trong tai lieu goc (hoac so thu tu hoc lieu voi bai cu). */
  sourcePage: number;
  sourceQuote: string;
  warnings: DraftWarning[];
}

export interface DraftSection {
  key: BlockKey;
  title: string;
  required: boolean;
  items: DraftItem[];
  warnings: DraftWarning[];
}

export interface QuickCheckQuestion {
  questionId: number;
  type: "MCQ_4" | "FILL_IN" | null;
  difficulty: string | null;
  stem: string;
  options: string[];
  correctOption: string | null;
  answerValue: string | null;
}

export interface JobDocument {
  position: number;
  documentId: number;
  title: string;
  pageFrom: number | null;
  pageTo: number | null;
}

/** LessonJobResponse */
export interface LessonJob {
  id: number;
  mode: LessonJobMode;
  status: JobStatus;
  topicId: number | null;
  lessonId: number | null;
  draftId: number | null;
  sectionKey: BlockKey | null;
  note: string | null;
  documents: JobDocument[];
  progressDone: number;
  progressTotal: number;
  estimatedCostUsd: number | string;
  costUsd: number | string;
  error: string | null;
  requestedBy: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface SectionJob {
  sectionKey: BlockKey;
  jobId: number;
  status: JobStatus;
  error: string | null;
}

export interface PreviousLesson {
  title: string;
  summary: string | null;
  templateVersion: string | null;
  materials: {
    type: string;
    title: string;
    url: string | null;
    body: string | null;
    sectionKey: string | null;
  }[];
}

/** LessonDraftResponse */
export interface LessonDraft {
  id: number;
  topicId: number;
  topicName: string | null;
  topicPath: string | null;
  subjectId: number | null;
  subjectCode: string | null;
  lessonId: number | null;
  jobId: number;
  jobMode: LessonJobMode | null;
  title: string;
  status: DraftStatus;
  templateVersion: string;
  subjectGroup: SubjectGroup;
  sections: DraftSection[];
  review: Partial<Record<BlockKey, ReviewState>>;
  warnings: DraftWarning[];
  quickCheck: QuickCheckQuestion[];
  documents: JobDocument[];
  sectionJobs: SectionJob[];
  previous: PreviousLesson | null;
  publishable: boolean;
  blockers: string[];
  createdBy: number;
  reviewedBy: number | null;
  publishedLessonId: number | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LessonDraftSummary {
  id: number;
  topicId: number;
  lessonId: number | null;
  jobId: number;
  title: string;
  status: DraftStatus;
  templateVersion: string;
  keptCount: number;
  reviewCount: number;
  redWarnings: number;
  yellowWarnings: number;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  publishedLessonId: number | null;
}

export interface SourcePage {
  pageNo: number;
  title: string | null;
  text: string;
}

export interface DraftSource {
  position: number;
  kind: "DOCUMENT" | "LESSON";
  documentId: number | null;
  title: string;
  mimeType: string;
  hasTextLayer: boolean;
  pageFrom: number | null;
  pageTo: number | null;
  pages: SourcePage[];
}

export interface LessonEstimate {
  jobCount: number;
  pages: number;
  lessonIds: number[];
  estimatedCostUsd: number | string;
  monthSpentUsd: number | string;
  pendingUsd: number | string;
  budgetUsd: number | string;
  withinBudget: boolean;
}

export interface LessonCoverage {
  subjectId: number;
  templateVersion: string;
  totalLessons: number;
  normalizedLessons: number;
  readyDrafts: number;
  activeJobs: number;
}

export interface TemplateBlock {
  key: BlockKey;
  title: string;
  required: boolean;
  minItems: number;
  maxItems: number;
  guide: string;
}

export interface LessonTemplateInfo {
  version: string;
  subjectGroup: SubjectGroup;
  subjectGroupLabel: string;
  blocks: TemplateBlock[];
}

export interface CreateLessonJobRequest {
  topicId: number;
  documents: { documentId: number; pageFrom?: number | null; pageTo?: number | null }[];
  grade?: number | null;
  note?: string | null;
}

export interface SectionItemInput {
  heading: string;
  content: string;
  level: string;
  solution: string;
  answer: string;
  sourceDoc: number;
  sourcePage: number;
  sourceQuote: string;
}

/** Ma loi nghiep vu soan bai (ErrorCode 7012–7019). */
export const LessonAiErrorCode = {
  DRAFT_NOT_FOUND: 7012,
  DRAFT_STATUS_INVALID: 7013,
  DRAFT_INCOMPLETE: 7014,
  JOB_CONFLICT: 7015,
  SECTION_INVALID: 7016,
  WARNINGS_UNACKNOWLEDGED: 7017,
  QUICK_CHECK_INVALID: 7018,
  NOTHING_TO_NORMALIZE: 7019,
} as const;
