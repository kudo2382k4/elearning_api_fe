import type { MasteryLevel } from "@/features/learning/types";
import type { PracticeMode, PracticeState, PracticeStatus, PracticeType } from "./types";

export const MODE_META: Record<PracticeMode, { label: string; short: string; className: string }> = {
  LEARN: { label: "Chế độ Học", short: "Học", className: "bg-blue-50 text-blue-700" },
  TIMED: { label: "Tính giờ", short: "Tính giờ", className: "bg-orange-50 text-orange-700" },
};

export const TYPE_LABEL: Record<PracticeType, string> = {
  TOPIC: "Theo chuyên đề",
  WRONG_BOOK: "Ôn sổ câu sai",
};

export const STATUS_META: Record<PracticeStatus | "AUTO", { label: string; className: string }> = {
  IN_PROGRESS: { label: "Đang làm", className: "bg-orange-50 text-orange-700" },
  COMPLETED: { label: "Hoàn thành", className: "bg-green-50 text-green-700" },
  AUTO: { label: "Tự nộp", className: "bg-blue-50 text-blue-700" },
  ABANDONED: { label: "Đã hủy", className: "bg-slate-100 text-slate-600" },
};

export const PRAISES = ["Chính xác!", "Tốt lắm!", "Đúng rồi!"] as const;
export const praiseFor = (n: number) => PRAISES[n % PRAISES.length]!;

export const COUNT_MIN = 5;
export const COUNT_MAX = 50;
export const MAX_TOPICS = 20;
export const STREAK_TO_MASTER = 2;
/** Thoi gian mac dinh che do Tinh gio: 1,5 phut/cau (chuan HSA 1–1,5 phut/cau). */
export const defaultMinutes = (count: number) => Math.min(180, Math.max(1, Math.ceil(count * 1.5)));

export const toNumber = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number(v) : (v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Phan tram 0–100 (backend tra BigDecimal 0..100). */
export const percentOf = (s: Pick<PracticeState, "percent" | "correctCount" | "questionCount">) =>
  s.percent != null
    ? Math.round(toNumber(s.percent))
    : s.questionCount
      ? Math.round(((s.correctCount ?? 0) / s.questionCount) * 100)
      : 0;

export function encouragement(percent: number) {
  if (percent >= 80) return "Rất tốt! Chuyên đề này đang vững dần.";
  if (percent >= 50) return "Khá ổn — xem lại các câu sai bên dưới nhé.";
  return "Đừng nản — ôn lại lý thuyết rồi luyện thêm ở mức Nhận biết.";
}

/** 754_000 -> "12:34"; tren 1 gio -> "1:02:03". */
export function formatClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** 750 -> "12 phút 30 giây". */
export function formatDurationVi(seconds: number | null | undefined) {
  if (seconds == null) return "—";
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts = [h ? `${h} giờ` : "", m ? `${m} phút` : "", s % 60 || (!h && !m) ? `${s % 60} giây` : ""];
  return parts.filter(Boolean).join(" ");
}

// ---------------- thong tin luot luu cuc bo ----------------

/**
 * Backend khong tra ten chuyen de / mon cua luot, cung khong tra thay doi nang luc. Khi tao luot, FE luu
 * tieu de + chuyen de + anh chup nang luc va so cau sai (localStorage) de hien o lich su va man ket qua.
 */
export interface PracticeMeta {
  label: string;
  type: PracticeType;
  subjectCode?: string;
  topicIds?: number[];
  /** Muc nang luc tung chuyen de luc tao luot. */
  abilityBefore?: Record<number, { name: string; level: MasteryLevel }>;
  wrongBookBefore?: { active: number; mastered: number };
}

const META_KEY = (id: number) => `hsa-practice-meta:${id}`;

export function savePracticeMeta(id: number, meta: PracticeMeta) {
  try {
    localStorage.setItem(META_KEY(id), JSON.stringify(meta));
  } catch {
    // bo qua (che do rieng tu / het dung luong)
  }
}

export function loadPracticeMeta(id: number): PracticeMeta | null {
  try {
    const raw = localStorage.getItem(META_KEY(id));
    return raw ? (JSON.parse(raw) as PracticeMeta) : null;
  } catch {
    return null;
  }
}

/** Tieu de luot: tu thong tin luu luc tao, khong co thi theo loai. */
export const practiceTitle = (id: number, type: PracticeType) => {
  const meta = loadPracticeMeta(id);
  return meta?.label ?? TYPE_LABEL[type];
};
