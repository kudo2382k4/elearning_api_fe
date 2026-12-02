import type { ChangeType, Difficulty, QuestionSource, QuestionStatus, QuestionType } from "./types";

export const STATUS_META: Record<QuestionStatus, { label: string; className: string }> = {
  DRAFT: { label: "Nháp", className: "bg-[#F1F5F9] text-[#64748B]" },
  IN_REVIEW: { label: "Chờ duyệt", className: "bg-[#DBEAFE] text-[#2563EB]" },
  APPROVED: { label: "Đã duyệt", className: "bg-[#DCFCE7] text-[#16A34A]" },
  REJECTED: { label: "Bị từ chối", className: "bg-[#FEE2E2] text-[#DC2626]" },
  RETIRED: { label: "Ngừng lưu hành", className: "bg-[#F5F5F4] text-[#78716C] line-through decoration-1" },
};
export const STATUSES = Object.keys(STATUS_META) as QuestionStatus[];

export const DIFFICULTY_META: Record<Difficulty, { label: string; short: string; className: string }> = {
  RECOGNITION: { label: "Nhận biết", short: "NB", className: "bg-blue-50 text-blue-700" },
  COMPREHENSION: { label: "Thông hiểu", short: "TH", className: "bg-blue-100 text-blue-800" },
  APPLICATION: { label: "Vận dụng", short: "VD", className: "bg-blue-200 text-blue-900" },
  HIGH_APPLICATION: { label: "Vận dụng cao", short: "VDC", className: "bg-blue-600 text-white" },
};
export const DIFFICULTIES = Object.keys(DIFFICULTY_META) as Difficulty[];

export const TYPE_META: Record<QuestionType, { label: string; short: string }> = {
  MCQ_4: { label: "Trắc nghiệm 4 phương án", short: "Trắc nghiệm" },
  FILL_IN: { label: "Điền đáp án", short: "Điền đáp án" },
};

export const SOURCE_META: Record<QuestionSource, { label: string }> = {
  INTERNAL: { label: "Nội bộ" },
  AI_GENERATED: { label: "AI sinh" },
};

export const CHANGE_META: Record<ChangeType, { label: string; className: string }> = {
  HUMAN_CREATED: { label: "Tạo mới", className: "bg-slate-100 text-slate-700" },
  HUMAN_EDITED: { label: "Sửa nội dung", className: "bg-blue-50 text-blue-700" },
  ANSWER_FIXED: { label: "SỬA ĐÁP ÁN", className: "bg-orange-100 text-orange-700 font-semibold" },
  AI_GENERATED: { label: "AI sinh", className: "bg-violet-100 text-violet-700" },
};

export const GRADES = [10, 11, 12] as const;
export const OPTION_LABELS = ["A", "B", "C", "D"] as const;
export const PAGE_SIZES = [20, 50, 100] as const;
