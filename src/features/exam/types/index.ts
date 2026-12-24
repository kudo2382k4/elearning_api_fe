export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "AUTO_SUBMITTED" | "ABANDONED";
export type PartStatus = "PENDING" | "IN_PROGRESS" | "LOCKED";
export type QuestionType = "MCQ_4" | "FILL_IN";
export type ReviewFilter = "ALL" | "WRONG" | "BLANK" | "FLAGGED";

/** To hop phan 3, vd Q01: LÍ - HÓA - SINH (TỰ CHỌN). */
export interface Part3Option {
  code: string;
  label: string;
  subjects: string[];
  questionCount: number;
}

/** GET /api/v1/exam-blueprints */
export interface Blueprint {
  code: string;
  name: string;
  description: string | null;
  breakSeconds: number;
  /** De co dinh: dung nguyen de goc. */
  fixed?: boolean;
  parts: {
    partNo: number;
    title: string;
    durationMinutes: number;
    /** null khi phan can chon to hop (so cau theo to hop, xem options). */
    questionCount: number | null;
    options: Part3Option[] | null;
  }[];
}

export interface PartView {
  partNo: number;
  title: string;
  durationMinutes: number;
  status: PartStatus;
  availableAt: string | null;
  startedAt: string | null;
  deadline: string | null;
  submittedAt: string | null;
  autoSubmitted: boolean;
  numberFrom: number | null;
  questionCount: number | null;
}

export interface ExamCurrentPassage {
  id: number;
  title: string | null;
  content: string;
  numberFrom: number;
  numberTo: number;
}

export interface ExamCurrentQuestion {
  number: number;
  questionId: number;
  type: QuestionType;
  subjectCode: string;
  stem: string;
  options: { label: string; content: string }[] | null;
  passageId: number | null;
  chosen: string | null;
  filled: string | null;
  flagged: boolean;
  timeMs: number;
}

export interface ExamCurrentPart {
  partNo: number;
  title: string;
  deadline: string;
  passages: ExamCurrentPassage[];
  questions: ExamCurrentQuestion[];
}

export interface SaveAnswerItem {
  questionId: number;
  chosen: string | null;
  filled: string | null;
  timeMs: number;
  flagged: boolean;
}

export interface SaveAnswersPayload {
  partNo: number;
  answers: SaveAnswerItem[];
}

export interface SaveAnswersResponse {
  saved: number;
  deadline: string;
  serverTime: string;
}

/** GET /api/v1/exams/current, /exams/{id}, POST /exams */
export interface ExamState {
  attemptId: number;
  blueprintCode: string;
  blueprintName: string;
  status: AttemptStatus;
  currentPart: number;
  partCount: number;
  breakSeconds: number;
  serverTime: string;
  nextPartAutoStartAt: string | null;
  parts: PartView[];
  part3Options: Part3Option[] | null;
  current: ExamCurrentPart | null;
}

/** GET /api/v1/exams (lich su) */
export interface AttemptSummary {
  attemptId: number;
  blueprintCode: string;
  blueprintName: string;
  status: AttemptStatus;
  startedAt: string;
  finishedAt: string | null;
  totalQuestions: number | null;
  totalCorrect: number | null;
  score: number | null;
}

/** GET /api/v1/exams/{id}/result */
export interface ExamResult {
  attemptId: number;
  blueprintName: string;
  status: AttemptStatus;
  startedAt: string;
  finishedAt: string | null;
  totalQuestions: number;
  totalCorrect: number;
  score: number;
  /** 0..100 */
  percent: number;
  parts: {
    partNo: number;
    title: string;
    questionCount: number;
    correctCount: number;
    percent: number;
    durationSeconds: number | null;
    autoSubmitted: boolean;
  }[];
  comparison: { previousAttemptId: number; previousScore: number; delta: number } | null;
}

/** GET /api/v1/exams/{id}/review */
export interface ReviewQuestion {
  number: number;
  partNo: number;
  questionId: number;
  type: QuestionType;
  subjectCode: string;
  stem: string;
  options: { label: string; content: string }[] | null;
  passageId: number | null;
  passageTitle: string | null;
  passageContent: string | null;
  chosen: string | null;
  filled: string | null;
  correctOption: string | null;
  answerValue: string | null;
  solution: string | null;
  correct: boolean;
  answered: boolean;
  flagged: boolean;
  timeMs: number;
}

export const ExamErrorCode = {
  EXAM_SESSION_ALREADY_OPEN: 5004,
  NO_OPEN_EXAM: 5005,
  EXAM_NOT_FOUND: 5006,
  EXAM_PART_INVALID: 5007,
  EXAM_PART_DEADLINE_PASSED: 5008,
  EXAM_INSUFFICIENT_QUESTIONS: 5010,
  EXAM_NOT_FINISHED: 5013,
} as const;

export const MAX_SCORE = 150;
