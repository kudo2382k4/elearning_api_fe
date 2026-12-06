import { z } from "zod";
import { normalizeFillIn } from "@/lib/fillin/normalize";
import type { Difficulty, OptionLabel, QuestionDetail, QuestionType } from "../types";

/** Trang thai form soan cau (chuoi rong = chua nhap). */
export interface QuestionForm {
  questionType: QuestionType;
  primaryTopicId: number | null;
  secondaryTopicIds: number[];
  grade: number | null;
  difficulty: Difficulty | null;
  passageId: number | null;
  clusterOrder: string;
  stem: string;
  options: [string, string, string, string];
  correctOption: OptionLabel | null;
  answerValue: string;
  solution: string;
  changeNote: string;
}

export const emptyForm = (passageId: number | null = null): QuestionForm => ({
  questionType: "MCQ_4",
  primaryTopicId: null,
  secondaryTopicIds: [],
  grade: null,
  difficulty: null,
  passageId,
  clusterOrder: "",
  stem: "",
  options: ["", "", "", ""],
  correctOption: null,
  answerValue: "",
  solution: "",
  changeNote: "",
});

export const formFromDetail = (q: QuestionDetail): QuestionForm => ({
  questionType: q.questionType,
  primaryTopicId: q.primaryTopicId,
  secondaryTopicIds: q.secondaryTopicIds ?? [],
  grade: q.grade,
  difficulty: q.difficulty,
  passageId: q.passageId,
  clusterOrder: q.clusterOrder != null ? String(q.clusterOrder) : "",
  stem: q.content.stem,
  options: [0, 1, 2, 3].map((i) => q.content.options?.[i]?.content ?? "") as QuestionForm["options"],
  correctOption: q.content.correctOption,
  answerValue: q.content.answerValue ?? "",
  solution: q.content.solution ?? "",
  changeNote: "",
});

export type FieldKey =
  | "type"
  | "primaryTopicId"
  | "secondaryTopicIds"
  | "grade"
  | "difficulty"
  | "passage"
  | "stem"
  | "options"
  | "answerValue"
  | "solution"
  | "changeNote";

/** Validate theo loai cau (trac nghiem du 4 phuong an + 1 dap an dung; cau dien co dap an la so). */
export const questionFormSchema = z
  .object({
    questionType: z.enum(["MCQ_4", "FILL_IN"]),
    primaryTopicId: z
      .number({ error: "Chọn chuyên đề chính" })
      .nullable()
      .refine((v) => v != null, "Chọn chuyên đề chính"),
    secondaryTopicIds: z.array(z.number()).max(5, "Tối đa 5 chuyên đề phụ"),
    grade: z
      .number()
      .nullable()
      .refine((v) => v != null, "Chọn lớp"),
    difficulty: z
      .string()
      .nullable()
      .refine((v) => v != null, "Chọn mức độ"),
    passageId: z.number().nullable(),
    clusterOrder: z
      .string()
      .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1), "Thứ tự trong chùm bắt đầu từ 1"),
    stem: z.string().refine((v) => v.trim().length > 0, "Đề bài không được để trống"),
    options: z.array(z.string()),
    correctOption: z.string().nullable(),
    answerValue: z.string().max(100, "Đáp án điền quá dài"),
    solution: z.string(),
    changeNote: z.string().max(500, "Ghi chú thay đổi tối đa 500 ký tự"),
  })
  .superRefine((v, ctx) => {
    if (v.questionType === "MCQ_4") {
      if (v.options.some((o) => !o.trim()))
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Nhập đủ nội dung 4 phương án A, B, C, D",
        });
      else if (!v.correctOption)
        ctx.addIssue({ code: "custom", path: ["options"], message: "Chọn một đáp án đúng" });
    } else if (!normalizeFillIn(v.answerValue)) {
      ctx.addIssue({
        code: "custom",
        path: ["answerValue"],
        message: "Đáp án câu điền phải là một số: số nguyên, số thập phân (0.5 hoặc 0,5) hoặc phân số (1/2)",
      });
    }
    if (v.primaryTopicId != null && v.secondaryTopicIds.includes(v.primaryTopicId))
      ctx.addIssue({
        code: "custom",
        path: ["secondaryTopicIds"],
        message: "Chuyên đề phụ không được trùng chuyên đề chính",
      });
  });

export function validateForm(f: QuestionForm): Partial<Record<FieldKey, string>> {
  const r = questionFormSchema.safeParse(f);
  if (r.success) return {};
  const out: Partial<Record<FieldKey, string>> = {};
  for (const issue of r.error.issues) {
    const k = String(issue.path[0]) as string;
    const key = (
      k === "questionType"
        ? "type"
        : k === "clusterOrder" || k === "passageId"
          ? "passage"
          : k === "correctOption"
            ? "options"
            : k
    ) as FieldKey;
    out[key] ??= issue.message;
  }
  return out;
}

/** Ma loi may chu -> truong lien quan (3004 phuong an, 3005 dap an, 3006 chuyen de, 3007/3008 ngu lieu). */
export const SERVER_FIELD: Record<number, FieldKey> = {
  3004: "options",
  3005: "answerValue",
  3006: "primaryTopicId",
  3007: "passage",
  3008: "passage",
  3002: "passage",
};
