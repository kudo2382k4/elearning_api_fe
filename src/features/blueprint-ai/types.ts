import type { BlueprintRequest, ExamSubjectCode } from "@/features/exam/types/admin";
import type { Difficulty } from "@/features/questionbank/types";

/** Kieu khop aigen/api/dto (Blueprint*) cua backend: AI phan tich de thi -> ma tran nhap. */

export type InventoryType = "MCQ_4" | "FILL_IN" | "OTHER";
export type BlueprintDraftStatus = "PROCESSING" | "READY" | "APPLIED" | "DISCARDED" | "FAILED";
export type WarningLevel = "ERROR" | "WARNING" | "INFO";

export interface ExamHeaderPart {
  partNo: number;
  title: string;
  durationMinutes: number;
  statedQuestions: number;
}

export interface ExamHeader {
  examTitle: string;
  totalQuestionsStated: number;
  breakMinutes: number;
  parts: ExamHeaderPart[];
}

export interface InventoryItem {
  number: number;
  partNo: number;
  subjectCode: ExamSubjectCode;
  questionType: InventoryType;
  /** "" = cau don */
  clusterKey: string;
  difficulty: Difficulty | null;
  /** 0..1 */
  confidence: number;
  page: number;
  evidence: string;
}

export interface BlueprintOptions {
  ignoreDifficulty: boolean;
  mergeClusters: boolean;
}

export interface BlueprintWarning {
  level: WarningLevel;
  code: string;
  message: string;
  partNo: number | null;
  numbers: number[];
}

export interface BlueprintDraft {
  id: number;
  jobId: number | null;
  jobStatus: string | null;
  jobError: string | null;
  documentId: number;
  documentTitle: string;
  status: BlueprintDraftStatus;
  hintCode: string | null;
  hintName: string | null;
  header: ExamHeader | null;
  items: InventoryItem[];
  options: BlueprintOptions;
  proposal: BlueprintRequest | null;
  warnings: BlueprintWarning[];
  canApply: boolean;
  appliedBlueprintCode: string | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface BlueprintDraftSummary {
  id: number;
  jobId: number | null;
  jobStatus: string | null;
  status: BlueprintDraftStatus;
  documentTitle: string;
  name: string | null;
  questionCount: number;
  partCount: number;
  errorCount: number;
  appliedBlueprintCode: string | null;
  createdAt: string;
}

export interface CreateBlueprintJobRequest {
  documentId: number;
  code?: string;
  name?: string;
}

export interface BlueprintEstimate {
  pages: number;
  calls: number;
  estimatedCostUsd: number;
  spentUsd: number;
  pendingUsd: number;
  budgetUsd: number;
  withinBudget: boolean;
}

export interface UpdateBlueprintDraftRequest {
  items: InventoryItem[];
  options: BlueprintOptions;
  header?: ExamHeader | null;
}

export interface SplitGroup {
  subjectCode: ExamSubjectCode;
  topicIds: number[];
  grade: number;
}

export interface SplitToBankResponse {
  jobs: {
    jobId: number;
    subjectCode: ExamSubjectCode;
    pageFrom: number;
    pageTo: number;
    questionCount: number;
  }[];
}

export const BlueprintDraftErrorCode = {
  NOT_FOUND: 7020,
  STATUS_INVALID: 7021,
  INVALID: 7022,
} as const;

/** GET/POST /blueprint-drafts/{id}/fixed — tinh trang de co dinh (thi nguyen de nhu file goc). */
export interface FixedExamRef {
  partNo: number;
  number: number;
  subjectCode: string;
  questionId: number | null;
}

export interface FixedExamStatus {
  draftId: number;
  blueprintCode: string | null;
  /** So cau trong bang ke (bo cau OTHER). */
  total: number;
  /** Da tach va luu vao ngan hang. */
  linked: number;
  /** Da gan va da duyet. */
  approved: number;
  missing: FixedExamRef[];
  unapproved: FixedExamRef[];
  fixed: boolean;
  active: boolean;
  ready: boolean;
  problems: string[];
  canBuild: boolean;
}
