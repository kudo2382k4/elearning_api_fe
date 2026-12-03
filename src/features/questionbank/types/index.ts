/** Kieu khop chinh xac DTO backend (questionbank/api/dto). Thoi gian: LocalDateTime dang chuoi ISO. */

export type QuestionType = "MCQ_4" | "FILL_IN";
export type Difficulty = "RECOGNITION" | "COMPREHENSION" | "APPLICATION" | "HIGH_APPLICATION";
export type QuestionStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "RETIRED";
export type QuestionSource = "INTERNAL" | "AI_GENERATED";
export type ChangeType = "AI_GENERATED" | "HUMAN_CREATED" | "HUMAN_EDITED" | "ANSWER_FIXED";
export type OptionLabel = "A" | "B" | "C" | "D";
export type IrtModel = "NONE" | "PL1" | "PL2" | "PL3";

/** GET /api/v1/admin/questions (items) va PassageResponse.questions */
export interface QuestionSummary {
  id: number;
  questionType: QuestionType;
  subjectId: number;
  primaryTopicId: number;
  grade: number;
  difficulty: Difficulty;
  status: QuestionStatus;
  source: QuestionSource;
  currentVersion: number;
  passageId: number | null;
  clusterOrder: number | null;
  stemPreview: string;
  updatedAt: string;
}

export interface QuestionOption {
  label: OptionLabel;
  content: string;
}

/** Noi dung mot phien ban (content trong chi tiet, GET .../versions/{no}) */
export interface QuestionContent {
  versionNo: number;
  stem: string;
  options: QuestionOption[] | null;
  correctOption: OptionLabel | null;
  answerValue: string | null;
  solution: string | null;
  changeType: ChangeType;
  changedBy: number | null;
  changeNote: string | null;
  createdAt: string;
}

export interface QuestionIrt {
  model: IrtModel | null;
  a: number | string | null;
  b: number | string | null;
  c: number | string | null;
  sampleSize: number | null;
  calibratedAt: string | null;
}

export interface QuestionStats {
  attemptCount: number | null;
  correctCount: number | null;
  avgTimeMs: number | null;
  flagCount: number | null;
}

/** GET /api/v1/admin/questions/{id} */
export interface QuestionDetail {
  id: number;
  questionType: QuestionType;
  subjectId: number;
  primaryTopicId: number;
  secondaryTopicIds: number[];
  grade: number;
  difficulty: Difficulty;
  status: QuestionStatus;
  source: QuestionSource;
  passageId: number | null;
  clusterOrder: number | null;
  currentVersion: number;
  content: QuestionContent;
  createdBy: number | null;
  reviewedBy: number | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  irt: QuestionIrt | null;
  stats: QuestionStats | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/v1/admin/questions/{id}/versions */
export interface VersionSummary {
  versionNo: number;
  changeType: ChangeType;
  changedBy: number | null;
  changeNote: string | null;
  current: boolean;
  createdAt: string;
}

/** POST /api/v1/admin/questions */
export interface CreateQuestionRequest {
  questionType: QuestionType;
  primaryTopicId: number;
  secondaryTopicIds?: number[];
  grade: number;
  difficulty: Difficulty;
  passageId?: number | null;
  clusterOrder?: number | null;
  stem: string;
  /** Dung 4 phan tu theo thu tu A -> D voi MCQ_4; bo trong voi FILL_IN. */
  options?: string[] | null;
  correctOption?: OptionLabel | null;
  answerValue?: string | null;
  solution?: string | null;
}

/** PUT /api/v1/admin/questions/{id} */
export type UpdateQuestionRequest = Omit<CreateQuestionRequest, "questionType" | "passageId"> & {
  changeNote?: string | null;
};

export interface ReviewRequest {
  decision: "APPROVE" | "REJECT";
  note?: string | null;
}

export interface QuestionFilters {
  status?: QuestionStatus;
  subjectId?: number;
  topicId?: number;
  type?: QuestionType;
  difficulty?: Difficulty;
  grade?: number;
  passageId?: number;
  source?: QuestionSource;
  page: number;
  size: number;
}

/** PassageResponse */
export interface Passage {
  id: number;
  subjectId: number;
  title: string | null;
  content: string;
  /** Chi co o GET /{id}; danh sach tra null. */
  questions: QuestionSummary[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface PassageRequest {
  subjectId: number;
  title?: string | null;
  content: string;
}

export const QuestionErrorCode = {
  QUESTION_NOT_FOUND: 3001,
  PASSAGE_NOT_FOUND: 3002,
  VERSION_NOT_FOUND: 3003,
  OPTIONS_INVALID: 3004,
  FILL_IN_INVALID: 3005,
  TOPIC_INVALID: 3006,
  PASSAGE_SUBJECT_MISMATCH: 3007,
  CLUSTER_ORDER_DUPLICATE: 3008,
  STATUS_INVALID: 3009,
  SELF_REVIEW: 3010,
  REVIEW_NOTE_REQUIRED: 3011,
  PASSAGE_IN_USE: 3012,
} as const;
