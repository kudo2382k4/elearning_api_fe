import type { Difficulty, QuestionType } from "@/features/questionbank/types";

/** Kieu khop BlueprintAdminResponse / BlueprintRequest (backend exam/api/dto). */

export type QuotaKind = "SINGLE" | "CLUSTER";
export type ExamSubjectCode =
  "MATH" | "LITERATURE" | "PHYSICS" | "CHEMISTRY" | "BIOLOGY" | "HISTORY" | "GEOGRAPHY" | "ENGLISH";

export interface BlueprintQuota {
  subjectCode: ExamSubjectCode;
  kind: QuotaKind;
  questionType: QuestionType | null;
  difficulty: Difficulty | null;
  quantity: number;
  clusterSize: number | null;
  /** Do may chu tinh: CLUSTER = quantity * clusterSize, SINGLE = quantity. */
  questionCount: number;
}

export interface BlueprintAdminPart {
  partNo: number;
  title: string;
  durationMinutes: number;
  quotas: BlueprintQuota[];
}

export interface BlueprintAdmin {
  id: number;
  code: string;
  name: string;
  description: string | null;
  breakSeconds: number;
  isActive: boolean;
  /** De co dinh: thi dung danh sach cau theo de goc, khong boc ngau nhien (co the thieu o du lieu cu). */
  fixed?: boolean;
  parts: BlueprintAdminPart[];
  updatedAt: string | null;
}

export interface BlueprintRequest {
  code: string;
  name: string;
  description?: string | null;
  breakSeconds: number;
  isActive: boolean;
  parts: {
    partNo: number;
    title: string;
    durationMinutes: number;
    quotas: {
      subjectCode: ExamSubjectCode;
      kind: QuotaKind;
      questionType?: QuestionType | null;
      difficulty?: Difficulty | null;
      quantity: number;
      clusterSize?: number | null;
    }[];
  }[];
}

export const BlueprintErrorCode = {
  NOT_FOUND: 5001,
  CODE_DUPLICATE: 5002,
  INVALID: 5003,
} as const;
