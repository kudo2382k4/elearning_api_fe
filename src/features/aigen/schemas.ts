import { z } from "zod";
import { LIMITS } from "./config";

/** Form tao yeu cau sinh. Khoang trang chi ap dung PDF; tai lieu > 40 trang bat buoc chon khoang trang. */
export const createJobSchema = z
  .object({
    documentId: z.number({ error: "Chọn tài liệu nguồn" }).int().positive("Chọn tài liệu nguồn"),
    mode: z.enum(["FROM_DOCUMENT", "SPLIT_EXAM"]),
    topicIds: z
      .array(z.number().int())
      .min(1, "Chọn ít nhất một chuyên đề")
      .max(LIMITS.maxTopics, `Tối đa ${LIMITS.maxTopics} chuyên đề`),
    questionType: z.enum(["MCQ_4", "FILL_IN"]).nullable(),
    difficulty: z.enum(["RECOGNITION", "COMPREHENSION", "APPLICATION", "HIGH_APPLICATION"]).nullable(),
    grade: z.number().int().min(10).max(12),
    count: z
      .number({ error: "Nhập số câu" })
      .int("Số câu phải là số nguyên")
      .min(1, `Số câu từ 1 đến ${LIMITS.maxCount}`)
      .max(LIMITS.maxCount, `Số câu từ 1 đến ${LIMITS.maxCount}`),
    pageMode: z.enum(["all", "range"]),
    pageFrom: z.number().int().nullable(),
    pageTo: z.number().int().nullable(),
    note: z.string().max(LIMITS.maxNote, `Ghi chú tối đa ${LIMITS.maxNote} ký tự`),
    /** Thong tin tai lieu de kiem tra khoang trang (khong gui len may chu). */
    docPages: z.number().int(),
    docIsPdf: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.docIsPdf) return;
    const mustRange = v.docPages > LIMITS.maxPagesPerJob;
    if (v.pageMode === "all") {
      if (mustRange)
        ctx.addIssue({
          code: "custom",
          path: ["pageMode"],
          message: `Tài liệu có ${v.docPages} trang. Mỗi yêu cầu gửi tối đa ${LIMITS.maxPagesPerJob} trang, hãy chọn khoảng trang`,
        });
      return;
    }
    if (v.pageFrom == null || v.pageTo == null) {
      ctx.addIssue({ code: "custom", path: ["pageFrom"], message: "Nhập trang bắt đầu và kết thúc" });
      return;
    }
    if (v.pageFrom < 1 || v.pageTo > v.docPages || v.pageFrom > v.pageTo) {
      ctx.addIssue({
        code: "custom",
        path: ["pageFrom"],
        message: `Khoảng trang phải nằm trong 1–${v.docPages} và trang đầu không lớn hơn trang cuối`,
      });
      return;
    }
    if (v.pageTo - v.pageFrom + 1 > LIMITS.maxPagesPerJob)
      ctx.addIssue({
        code: "custom",
        path: ["pageFrom"],
        message: `Mỗi yêu cầu gửi tối đa ${LIMITS.maxPagesPerJob} trang. Hãy chia nhỏ tài liệu`,
      });
  });

export type CreateJobForm = z.infer<typeof createJobSchema>;

/** Doi gia tri form sang body API (bo truong phu, khoang trang rong = toan bo). */
export function toCreateJobRequest(v: CreateJobForm) {
  const range = v.docIsPdf && v.pageMode === "range";
  return {
    documentId: v.documentId,
    mode: v.mode,
    topicIds: v.topicIds,
    questionType: v.questionType ?? null,
    difficulty: v.difficulty ?? null,
    grade: v.grade,
    count: v.count,
    pageFrom: range ? v.pageFrom : null,
    pageTo: range ? v.pageTo : null,
    note: v.note.trim() ? v.note.trim() : null,
  };
}
