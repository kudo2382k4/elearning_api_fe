export type MasteryLevel = "INSUFFICIENT_DATA" | "WEAK" | "NEEDS_WORK" | "SOLID";
export type Difficulty = "RECOGNITION" | "COMPREHENSION" | "APPLICATION" | "HIGH_APPLICATION";
export type PracticeType = "TOPIC" | "WRONG_BOOK";

/** GET /api/v1/learning/overview */
export interface LearningOverview {
  totalAnswered: number;
  totalCorrect: number;
  /** 0..1 */
  accuracy: number;
  answeredLast7Days: number;
  activeDaysLast7: number;
  streakDays: number;
  wrongBookActive: number;
  wrongBookMastered: number;
  topicsByLevel: Partial<Record<MasteryLevel, number>>;
}

export interface SuggestedPractice {
  type: PracticeType;
  topicIds: number[];
  difficulties: Difficulty[];
  count: number;
}

/** GET /api/v1/learning/recommendations */
export interface Recommendation {
  topicId: number;
  topicName: string;
  subjectCode: string;
  masteryLevel: MasteryLevel;
  attempted: number;
  recentCorrectRate: number | null;
  priority: number;
  reason: string;
  suggestedPractice: SuggestedPractice;
}

/** GET /api/v1/learning/abilities */
export interface Ability {
  topicId: number;
  topicName: string | null;
  parentId: number | null;
  level: number | null;
  subjectCode: string;
  attempted: number;
  correct: number;
  correctRate: number | null;
  recentCorrectRate: number | null;
  masteryLevel: MasteryLevel;
  avgTimeMs: number | null;
  benchmarkMs: number;
  slow: boolean;
  minRequired: number;
}

/** GET /api/v1/learning/breakdown */
export interface Breakdown {
  days: number;
  subjectCode: string | null;
  totalAnswered: number;
  byDifficulty: {
    difficulty: Difficulty;
    attempted: number;
    correct: number;
    correctRate: number | null;
    avgTimeMs: number | null;
  }[];
  slowButCorrect: {
    topicId: number;
    topicName: string;
    correctAnswers: number;
    avgCorrectTimeMs: number;
    benchmarkMs: number;
  }[];
}

export const MASTERY_ORDER: MasteryLevel[] = ["WEAK", "NEEDS_WORK", "SOLID", "INSUFFICIENT_DATA"];

export const MASTERY_LABEL: Record<MasteryLevel, string> = {
  SOLID: "Vững",
  NEEDS_WORK: "Cần củng cố",
  WEAK: "Yếu",
  INSUFFICIENT_DATA: "Chưa đủ dữ liệu",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  RECOGNITION: "Nhận biết",
  COMPREHENSION: "Thông hiểu",
  APPLICATION: "Vận dụng",
  HIGH_APPLICATION: "Vận dụng cao",
};
