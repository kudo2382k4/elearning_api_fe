/** Kieu khop chinh xac DTO backend module learning (practice + wrong-book). Thoi gian: Instant dang chuoi ISO. */
import type { Difficulty, PracticeType } from "@/features/learning/types";

export type { Difficulty, PracticeType };
export type PracticeMode = "LEARN" | "TIMED";
export type PracticeStatus = "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
export type OptionLabel = "A" | "B" | "C" | "D";

/** POST /api/v1/practices */
export interface CreatePracticeRequest {
  type: PracticeType;
  mode: PracticeMode;
  topicIds?: number[];
  subjectCode?: string;
  difficulties?: Difficulty[];
  count: number;
  timeLimitMinutes?: number;
  /** TOPIC: lam dung cac cau nay (vd "Tu kiem tra nhanh" cua bai hoc). */
  questionIds?: number[];
}

export interface PracticeFeedback {
  correct: boolean;
  correctOption: OptionLabel | null;
  answerValue: string | null;
  solution: string | null;
}

/** PracticeQuestionView */
export interface PracticeQuestion {
  number: number;
  questionId: number;
  type: "MCQ_4" | "FILL_IN";
  stem: string;
  options: { label: OptionLabel; content: string }[] | null;
  passage: { id: number; title: string | null; content: string } | null;
  chosen: OptionLabel | null;
  filled: string | null;
  timeMs: number;
  answered: boolean;
  feedback: PracticeFeedback | null;
}

/** PracticeStateResponse */
export interface PracticeState {
  practiceId: number;
  type: PracticeType;
  mode: PracticeMode;
  status: PracticeStatus;
  autoCompleted: boolean;
  questionCount: number;
  answeredCount: number;
  correctCount: number | null;
  percent: number | string | null;
  startedAt: string;
  deadline: string | null;
  completedAt: string | null;
  durationSeconds: number | null;
  serverTime: string;
  questions: PracticeQuestion[];
}

/** LearnAnswerRequest (cung la phan tu cua TimedAnswersRequest) */
export interface AnswerItem {
  questionId: number;
  chosen?: OptionLabel | null;
  filled?: string | null;
  timeMs: number;
}

/** PracticeSummaryResponse */
export interface PracticeSummary {
  practiceId: number;
  type: PracticeType;
  mode: PracticeMode;
  status: PracticeStatus;
  questionCount: number;
  correctCount: number | null;
  startedAt: string;
  completedAt: string | null;
}

/** WrongBookEntryResponse */
export interface WrongBookEntry {
  questionId: number;
  subjectCode: string;
  topicId: number;
  topicName: string | null;
  stemPreview: string;
  wrongCount: number;
  correctStreak: number;
  streakToMaster: number;
  lastWrongAt: string;
}

/** Ma loi nghiep vu luyen tap (6002–6011). */
export const PracticeErrorCode = {
  INVALID: 6002,
  TOPIC_NOT_FOUND: 6003,
  NO_QUESTIONS: 6004,
  WRONG_BOOK_EMPTY: 6005,
  FINISHED: 6006,
  WRONG_MODE: 6007,
  ALREADY_ANSWERED: 6008,
  NOT_IN_PRACTICE: 6009,
  WRONG_ANSWER_TYPE: 6010,
  TIME_UP: 6011,
} as const;
