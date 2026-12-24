/** Kieu khop chinh xac DTO backend module aigen (aigen/api/dto). Thoi gian: LocalDateTime dang chuoi ISO. */
import type { Difficulty, QuestionType } from "@/features/questionbank/types";

export type GenerationMode = "FROM_DOCUMENT" | "SPLIT_EXAM";
export type JobStatus = "QUEUED" | "RUNNING" | "VALIDATING" | "DONE" | "FAILED" | "CANCELLED";
export type ItemStatus = "ACCEPTED" | "REJECTED_RULES" | "REJECTED_SOURCE" | "REJECTED_VERIFY" | "DUPLICATE";

/** DocumentResponse */
/** Gia tri "mon" cua tai lieu la de thi tong hop nhieu mon (backend luu subjectId = null). */
export const MIXED_SUBJECT = "MIXED" as const;
export const MIXED_SUBJECT_LABEL = "Đề thi tổng hợp (nhiều môn)";
/** Mon cua tai lieu khi tai len / loc: id mon hoac de tong hop. */
export type DocumentSubject = number | typeof MIXED_SUBJECT;

export interface SourceDocument {
  id: number;
  title: string;
  subjectId: number | null;
  fileName: string;
  mimeType: "application/pdf" | "image/png" | "image/jpeg" | string;
  sizeBytes: number;
  pageCount: number;
  hasTextLayer: boolean;
  uploadedBy: number;
  createdAt: string;
}

/** CreateJobRequest (dung cho ca tao va uoc tinh) */
export interface CreateJobRequest {
  documentId: number;
  mode: GenerationMode;
  topicIds: number[];
  questionType?: QuestionType | null;
  difficulty?: Difficulty | null;
  grade: number;
  count: number;
  pageFrom?: number | null;
  pageTo?: number | null;
  note?: string | null;
}

/** EstimateResponse (USD la BigDecimal -> co the den dang so hoac chuoi) */
export interface EstimateResponse {
  pages: number;
  estimatedCostUsd: number | string;
  monthSpentUsd: number | string;
  pendingEstimateUsd: number | string;
  budgetUsd: number | string;
  withinBudget: boolean;
}

/** JobSummaryResponse */
export interface JobSummary {
  id: number;
  documentId: number;
  documentTitle: string | null;
  mode: GenerationMode;
  status: JobStatus;
  subjectId: number;
  topicIds: number[];
  questionType: QuestionType | null;
  difficulty: Difficulty | null;
  grade: number | null;
  requestedCount: number;
  /** So cau qua kiem tra tu dong. */
  acceptedCount: number;
  /** So cau admin da duyet va luu vao ngan hang. */
  savedCount: number;
  rejectedCount: number;
  progressDone: number;
  progressTotal: number;
  model: string;
  estimatedCostUsd: number | string;
  costUsd: number | string;
  error: string | null;
  requestedBy: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

/** GeneratedQuestionView */
export interface GeneratedQuestionView {
  questionType: string;
  difficulty: string;
  grade: number | null;
  topicId: number | null;
  stem: string;
  options: string[] | null;
  correctOption: string | null;
  answerValue: string | null;
  solution: string | null;
  distractorNotes: string[] | null;
}

/** GenerationItemResponse */
export interface GenerationItem {
  id: number;
  itemNo: number;
  status: ItemStatus;
  rejectReason: string | null;
  warnings: string[];
  question: GeneratedQuestionView | null;
  sourcePage: number | null;
  sourceQuote: string | null;
  verifyAnswer: string | null;
  /** Co khi admin da luu cau vao ngan hang (cau nhap). */
  questionId: number | null;
  reviewState: ReviewState;
  /** Ban AI goc neu cau da bi sua / sinh lai. */
  originalQuestion: GeneratedQuestionView | null;
  /** Tach de: so cau tren de goc. */
  sourceNumber?: number | null;
  /** Tach de: khoa chum ngu lieu (cung khoa = cung doan van). */
  passageKey?: string | null;
  /** Doan ngu lieu cua chum (chi co o cau dau chum). */
  passageText?: string | null;
}

export type ReviewState = "PENDING" | "KEPT" | "EDITED" | "DISCARDED";

export interface ItemJob {
  itemId: number;
  jobId: number;
  status: JobStatus;
  error: string | null;
}

/** POST /jobs/{id}/save */
export interface SaveItemsResponse {
  saved: number;
  failures: { itemId: number; itemNo: number; message: string }[];
  job: JobDetail;
}

/** PUT /jobs/{id}/items/{itemId} */
export interface UpdateItemRequest {
  questionType: "MCQ_4" | "FILL_IN";
  difficulty: string;
  topicId: number;
  stem: string;
  options: string[];
  correctOption: string | null;
  answerValue: string | null;
  solution: string;
  sourcePage: number | null;
  sourceQuote: string;
}

/** JobDetailResponse */
export interface JobDetail {
  job: JobSummary;
  pageFrom: number | null;
  pageTo: number | null;
  note: string | null;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  items: GenerationItem[];
  /** Job sinh lai gan nhat cua tung cau. */
  itemJobs: ItemJob[];
}

/** UsageResponse */
export interface UsageResponse {
  month: string;
  budgetUsd: number | string;
  spentUsd: number | string;
  pendingEstimateUsd: number | string;
  jobCount: number;
  acceptedCount: number;
  inputTokens: number;
  outputTokens: number;
  byUser: { userId: number; jobCount: number; costUsd: number | string }[];
  /** Tach theo loai: sinh cau hoi / soan bai (soan moi, chuan hoa, soan lai khoi). */
  questionSpentUsd?: number | string;
  lessonSpentUsd?: number | string;
  questionJobCount?: number;
  lessonJobCount?: number;
}

/** Ma loi nghiep vu module aigen (ErrorCode 7001–7011). */
export const AiErrorCode = {
  DOCUMENT_NOT_FOUND: 7001,
  DOCUMENT_UNSUPPORTED: 7002,
  DOCUMENT_TOO_LARGE: 7003,
  JOB_NOT_FOUND: 7004,
  JOB_STATUS_INVALID: 7005,
  BUDGET_EXCEEDED: 7006,
  RATE_LIMITED: 7007,
  PROVIDER_ERROR: 7008,
  DISABLED: 7009,
  JOB_REQUEST_INVALID: 7010,
  RIGHTS_NOT_CONFIRMED: 7011,
} as const;
