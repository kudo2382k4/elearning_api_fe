import type { GenerationItem, GenerationMode, ItemStatus, JobStatus, ReviewState } from "./types";

export const JOB_STATUS_META: Record<JobStatus, { label: string; className: string; spinning?: boolean }> = {
  QUEUED: { label: "Đang chờ", className: "bg-[#F1F5F9] text-[#64748B]" },
  RUNNING: { label: "Đang sinh", className: "bg-[#F5F3FF] text-[#7C3AED]", spinning: true },
  VALIDATING: { label: "Đang kiểm tra", className: "bg-[#DBEAFE] text-[#2563EB]", spinning: true },
  DONE: { label: "Hoàn tất", className: "bg-[#DCFCE7] text-[#16A34A]" },
  FAILED: { label: "Lỗi", className: "bg-[#FEE2E2] text-[#DC2626]" },
  CANCELLED: { label: "Đã hủy", className: "bg-[#F5F5F4] text-[#78716C]" },
};
export const JOB_STATUSES = Object.keys(JOB_STATUS_META) as JobStatus[];
export const ACTIVE_STATUSES: readonly JobStatus[] = ["QUEUED", "RUNNING", "VALIDATING"];
export const isActive = (s: JobStatus) => ACTIVE_STATUSES.includes(s);

export const ITEM_STATUS_META: Record<ItemStatus, { label: string; short: string; className: string }> = {
  ACCEPTED: { label: "Đạt kiểm tra", short: "Đạt", className: "bg-[#DCFCE7] text-[#16A34A]" },
  REJECTED_RULES: { label: "Sai quy tắc", short: "sai quy tắc", className: "bg-[#FEE2E2] text-[#DC2626]" },
  REJECTED_SOURCE: {
    label: "Không khớp nguồn",
    short: "không khớp nguồn",
    className: "bg-[#FFEDD5] text-[#EA580C]",
  },
  REJECTED_VERIFY: {
    label: "Nghi sai đáp án",
    short: "nghi sai đáp án",
    className: "bg-[#FEE2E2] text-[#B91C1C]",
  },
  DUPLICATE: { label: "Trùng câu đã có", short: "trùng", className: "bg-[#F1F5F9] text-[#64748B]" },
};
export const REJECT_STATUSES: readonly ItemStatus[] = [
  "REJECTED_VERIFY",
  "REJECTED_SOURCE",
  "DUPLICATE",
  "REJECTED_RULES",
];

export const MODE_META: Record<GenerationMode, { label: string; short: string; description: string }> = {
  FROM_DOCUMENT: {
    label: "Sinh câu mới từ tài liệu",
    short: "Sinh mới",
    description: "AI đọc nội dung và viết câu hỏi mới bám sát kiến thức trong tài liệu.",
  },
  SPLIT_EXAM: {
    label: "Tách câu từ đề có sẵn",
    short: "Tách đề",
    description: "Tài liệu là đề thi; AI chép từng câu thành câu hỏi có cấu trúc, kèm đáp án và lời giải.",
  },
};

export const LIMITS = {
  maxFileMb: 20,
  maxPages: 100,
  maxPagesPerJob: 40,
  maxTopics: 10,
  maxCount: 30,
  maxNote: 1000,
  acceptedExtensions: [".pdf", ".png", ".jpg", ".jpeg"],
} as const;

/** 5 lop kiem tra theo thu tu cua pipeline backend. */
export const CHECKS = [
  { key: "rules", label: "Quy tắc", description: "Đủ 4 phương án, đáp án hợp lệ, công thức LaTeX đúng." },
  {
    key: "source",
    label: "Nguồn",
    description: "Đoạn trích nguồn phải có thật trong trang tài liệu đã khai.",
  },
  {
    key: "duplicate",
    label: "Trùng",
    description: "Không gần giống câu đã có trong ngân hàng hoặc trong cùng lần sinh.",
  },
  {
    key: "verify",
    label: "Giải lại",
    description: "Một mô hình mạnh hơn giải độc lập, không xem đáp án; ra khác mà chắc chắn thì loại.",
  },
  {
    key: "level",
    label: "Mức độ",
    description: "Đánh giá lại mức độ; lệch từ 2 bậc thì cảnh báo, không loại.",
  },
] as const;

export type CheckState = "pass" | "fail" | "warn" | "skip";

const FAIL_AT: Partial<Record<ItemStatus, number>> = {
  REJECTED_RULES: 0,
  REJECTED_SOURCE: 1,
  DUPLICATE: 2,
  REJECTED_VERIFY: 3,
};

/**
 * Suy trang thai 5 cham CheckPipeline tu status + warnings (backend khong tra tung lop):
 * cham do = lop loai cau; cac cham sau do xam; canh bao theo noi dung warning.
 */
export function checkStates(item: Pick<GenerationItem, "status" | "warnings">): CheckState[] {
  const failAt = FAIL_AT[item.status];
  const states: CheckState[] = CHECKS.map((_, i) =>
    failAt == null ? "pass" : i < failAt ? "pass" : i === failAt ? "fail" : "skip",
  );
  for (const w of item.warnings ?? []) {
    const t = w.toLowerCase();
    const idx = t.includes("đối chiếu nguồn")
      ? 1
      : t.includes("giải lại")
        ? 3
        : t.includes("mức độ")
          ? 4
          : -1;
    if (idx >= 0 && states[idx] === "pass") states[idx] = "warn";
  }
  return states;
}

/** Cau da luu vao ngan hang (khong sua o trang duyet nua). */
export const isSaved = (item: Pick<GenerationItem, "questionId">) => item.questionId != null;

/** Giu nguyen duoc khong: cau vi pham quy tac phai Sua / Sinh lai. */
export const canKeep = (item: Pick<GenerationItem, "status" | "questionId">) =>
  item.questionId == null && item.status !== "REJECTED_RULES";

/** Giu cau bi loai o buoc kiem tra (nguon / giai lai / trung) can xac nhan da xem ly do. */
export const needsAck = (item: Pick<GenerationItem, "status">) =>
  item.status !== "ACCEPTED" && item.status !== "REJECTED_RULES";

export const isApproved = (item: Pick<GenerationItem, "reviewState">) =>
  item.reviewState === "KEPT" || item.reviewState === "EDITED";

/** Cau da duyet, chua luu -> se vao ngan hang khi bam "Luu vao ngan hang". */
export const readyToSave = (item: Pick<GenerationItem, "reviewState" | "questionId">) =>
  isApproved(item) && item.questionId == null;

export const REVIEW_META: Record<ReviewState, { label: string; className: string }> = {
  PENDING: { label: "Chờ duyệt", className: "bg-slate-100 text-slate-600" },
  KEPT: { label: "Đã giữ", className: "bg-emerald-50 text-emerald-700" },
  EDITED: { label: "Đã sửa", className: "bg-emerald-50 text-emerald-700" },
  DISCARDED: { label: "Đã bỏ", className: "bg-slate-100 text-slate-400 line-through" },
};

// ---------------- dinh dang ----------------

const LEVEL_LABEL: Record<string, string> = {
  RECOGNITION: "Nhận biết",
  COMPREHENSION: "Thông hiểu",
  APPLICATION: "Vận dụng",
  HIGH_APPLICATION: "Vận dụng cao",
};

/** Canh bao tu may chu chua ma muc do (APPLICATION...) -> doi sang nhan tieng Viet. */
export const humanizeWarning = (w: string) =>
  w.replace(/\b(HIGH_APPLICATION|RECOGNITION|COMPREHENSION|APPLICATION)\b/g, (m) => LEVEL_LABEL[m] ?? m);

export const toNumber = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number(v) : (v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** "$0.42"; duoi $0.01 (khac 0) -> "< $0.01". */
export function formatUsd(v: number | string | null | undefined) {
  const n = toNumber(v);
  if (n > 0 && n < 0.01) return "< $0.01";
  return `$${n.toFixed(2)}`;
}

/** 1.234.567 -> "1,2 triệu"; 45.000 -> "45 nghìn". */
export function formatTokens(n: number | null | undefined) {
  const v = n ?? 0;
  const fmt = (x: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(x);
  if (v >= 1_000_000) return `${fmt(v / 1_000_000)} triệu`;
  if (v >= 1_000) return `${fmt(v / 1_000)} nghìn`;
  return fmt(v);
}

export function formatBytes(n: number) {
  const fmt = (x: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(x);
  if (n >= 1024 * 1024) return `${fmt(n / 1024 / 1024)} MB`;
  if (n >= 1024) return `${fmt(n / 1024)} KB`;
  return `${n} B`;
}

/** Thoi luong giua 2 moc ISO: "2 phút 15 giây". */
export function formatSpan(from: string | null, to: string | null, now = Date.now()) {
  if (!from) return "—";
  const s = Math.max(0, Math.round(((to ? new Date(to).getTime() : now) - new Date(from).getTime()) / 1000));
  const m = Math.floor(s / 60);
  if (m === 0) return `${s} giây`;
  return s % 60 ? `${m} phút ${s % 60} giây` : `${m} phút`;
}

/** Ten tep bo duoi: "De_cuong.pdf" -> "De_cuong". */
export const stripExtension = (name: string) => name.replace(/\.[^.]+$/, "");

export const isPdf = (mime: string) => mime === "application/pdf";

/** Kiem tra tep phia trinh duyet truoc khi gui (duoi + dung luong). null = hop le. */
export function validateFile(file: { name: string; size: number }): string | null {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".doc") || lower.endsWith(".docx"))
    return "Chưa hỗ trợ file Word. Hãy xuất sang PDF trước khi tải lên.";
  if (!LIMITS.acceptedExtensions.some((ext) => lower.endsWith(ext)))
    return "Chỉ hỗ trợ tệp PDF, PNG hoặc JPG.";
  if (file.size === 0) return "Tệp rỗng.";
  if (file.size > LIMITS.maxFileMb * 1024 * 1024) return `Tệp vượt quá ${LIMITS.maxFileMb}MB.`;
  return null;
}
