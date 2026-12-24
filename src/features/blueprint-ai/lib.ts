import { EXAM_SUBJECTS } from "@/features/exam/lib/blueprint-math";
import type { BlueprintRequest, ExamSubjectCode } from "@/features/exam/types/admin";
import type { BlueprintDraft, BlueprintWarning, InventoryItem, InventoryType, WarningLevel } from "./types";

export const SUBJECT_LABEL = Object.fromEntries(EXAM_SUBJECTS.map((s) => [s.code, s.label])) as Record<
  ExamSubjectCode,
  string
>;

export const TYPE_LABEL: Record<InventoryType, string> = {
  MCQ_4: "Trắc nghiệm",
  FILL_IN: "Điền đáp án",
  OTHER: "Dạng khác",
};

export const LOW_CONFIDENCE = 0.6;

export const LEVEL_META: Record<WarningLevel, { label: string; className: string }> = {
  ERROR: { label: "Lỗi", className: "border-red-200 bg-red-50 text-red-800" },
  WARNING: { label: "Cảnh báo", className: "border-amber-200 bg-amber-50 text-amber-900" },
  INFO: { label: "Lưu ý", className: "border-sky-200 bg-sky-50 text-sky-900" },
};

/** Loi truoc, roi canh bao, roi luu y. */
export function sortWarnings(ws: BlueprintWarning[]) {
  const rank: Record<WarningLevel, number> = { ERROR: 0, WARNING: 1, INFO: 2 };
  return [...ws].sort((a, b) => rank[a.level] - rank[b.level]);
}

/** So cau tung dong dinh muc / tung phan / ca ma tran de xuat. */
export const quotaCount = (q: BlueprintRequest["parts"][number]["quotas"][number]) =>
  q.kind === "CLUSTER" ? q.quantity * (q.clusterSize ?? 0) : q.quantity;

export const partTotal = (p: BlueprintRequest["parts"][number]) =>
  p.quotas.reduce((s, q) => s + quotaCount(q), 0);

export const proposalTotal = (p: BlueprintRequest | null) =>
  p ? p.parts.reduce((s, x) => s + partTotal(x), 0) : 0;

/** Bang ke theo phan, giu thu tu so cau. */
export function groupByPart(items: InventoryItem[]) {
  const map = new Map<number, InventoryItem[]>();
  for (const it of [...items].sort((a, b) => a.partNo - b.partNo || a.number - b.number)) {
    map.set(it.partNo, [...(map.get(it.partNo) ?? []), it]);
  }
  return [...map.entries()].map(([partNo, rows]) => ({ partNo, rows }));
}

/** Khoa cua mot dong (so cau co the trung giua cac phan). */
export const rowKey = (it: Pick<InventoryItem, "partNo" | "number">) => `${it.partNo}#${it.number}`;

/** Cau bi canh bao (so cau xuat hien trong canh bao co partNo, hoac canh bao toan de). */
export function flaggedRows(warnings: BlueprintWarning[]) {
  const out = new Map<string, WarningLevel>();
  for (const w of warnings) {
    for (const n of w.numbers) {
      const key = w.partNo != null ? `${w.partNo}#${n}` : `*#${n}`;
      if (!out.has(key) || w.level === "ERROR") out.set(key, w.level);
    }
  }
  return out;
}

export function rowFlag(flags: Map<string, WarningLevel>, it: InventoryItem): WarningLevel | null {
  return flags.get(rowKey(it)) ?? flags.get(`*#${it.number}`) ?? null;
}

/** Mon co trong bang ke (bo cau OTHER) kem so cau, theo thu tu mon chuan. */
export function subjectsOf(items: InventoryItem[]) {
  const counts = new Map<ExamSubjectCode, number>();
  for (const it of items) {
    if (it.questionType !== "OTHER") counts.set(it.subjectCode, (counts.get(it.subjectCode) ?? 0) + 1);
  }
  return EXAM_SUBJECTS.filter((s) => counts.has(s.code)).map((s) => ({ ...s, count: counts.get(s.code)! }));
}

/** Ma tran de xuat -> gia tri ban dau cua trinh soan (luon o trang thai Khong dung). */
export function proposalForEditor(d: BlueprintDraft): BlueprintRequest | null {
  return d.proposal ? { ...d.proposal, isActive: false } : null;
}

export const draftStatusLabel: Record<BlueprintDraft["status"], string> = {
  PROCESSING: "Đang phân tích",
  READY: "Chờ duyệt",
  APPLIED: "Đã lưu thành ma trận",
  DISCARDED: "Đã bỏ",
  FAILED: "Phân tích lỗi",
};
