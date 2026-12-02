import type { Difficulty } from "@/features/questionbank/types";
import type { ExamSubjectCode, QuotaKind } from "../types/admin";

/** Dinh muc dang soan (truoc khi gui); so co the rong khi nguoi dung dang go. */
export interface QuotaDraft {
  subjectCode: ExamSubjectCode;
  kind: QuotaKind;
  questionType: "MCQ_4" | "FILL_IN" | null;
  difficulty: Difficulty | null;
  quantity: number | null;
  clusterSize: number | null;
}

export interface PartDraft {
  partNo: number;
  title: string;
  durationMinutes: number | null;
  quotas: QuotaDraft[];
}

export const EXAM_SUBJECTS: { code: ExamSubjectCode; label: string; short: string }[] = [
  { code: "MATH", label: "Toán", short: "TOÁN" },
  { code: "LITERATURE", label: "Văn", short: "VĂN" },
  { code: "PHYSICS", label: "Vật lí", short: "LÍ" },
  { code: "CHEMISTRY", label: "Hóa học", short: "HÓA" },
  { code: "BIOLOGY", label: "Sinh học", short: "SINH" },
  { code: "HISTORY", label: "Lịch sử", short: "SỬ" },
  { code: "GEOGRAPHY", label: "Địa lí", short: "ĐỊA" },
  { code: "ENGLISH", label: "Tiếng Anh", short: "TIẾNG ANH" },
];
const SHORT = Object.fromEntries(EXAM_SUBJECTS.map((s) => [s.code, s.short])) as Record<
  ExamSubjectCode,
  string
>;

/** Thu tu chuan cac mon khoa hoc khi sinh to hop (ExamSubject.SCIENCES). */
const SCIENCES: ExamSubjectCode[] = ["PHYSICS", "CHEMISTRY", "BIOLOGY", "HISTORY", "GEOGRAPHY"];
const SOCIAL = new Set<ExamSubjectCode>(["HISTORY", "GEOGRAPHY"]);
const SCIENCE_PICK = 3;

export const quotaQuestionCount = (q: Pick<QuotaDraft, "kind" | "quantity" | "clusterSize">) =>
  q.kind === "CLUSTER" ? (q.quantity ?? 0) * (q.clusterSize ?? 0) : (q.quantity ?? 0);

export const partQuestionCount = (p: PartDraft) => p.quotas.reduce((s, q) => s + quotaQuestionCount(q), 0);

export interface Part3Option {
  code: string;
  label: string;
  subjects: ExamSubjectCode[];
  questionCount: number;
}

/**
 * Ban TS cua Part3Options (backend): moi bo 3 mon khoa hoc co dinh muc, cong Tieng Anh neu co.
 * To hop it mon xa hoi truoc, cung so mon xa hoi thi theo thu tu Li, Hoa, Sinh, Su, Dia.
 */
export function part3Options(part: PartDraft): Part3Option[] {
  const present = new Set(part.quotas.map((q) => q.subjectCode));
  const sciences = SCIENCES.filter((s) => present.has(s));
  const combos: ExamSubjectCode[][] = [];
  if (sciences.length >= SCIENCE_PICK) {
    const pick = (start: number, cur: ExamSubjectCode[]) => {
      if (cur.length === SCIENCE_PICK) return void combos.push([...cur]);
      for (let i = start; i < sciences.length; i++) pick(i + 1, [...cur, sciences[i]!]);
    };
    pick(0, []);
    const social = (c: ExamSubjectCode[]) => c.filter((s) => SOCIAL.has(s)).length;
    combos.sort((a, b) => {
      const d = social(a) - social(b);
      if (d) return d;
      for (let i = 0; i < a.length; i++) {
        const c = SCIENCES.indexOf(a[i]!) - SCIENCES.indexOf(b[i]!);
        if (c) return c;
      }
      return 0;
    });
  }
  const countOf = (subjects: ExamSubjectCode[]) =>
    part.quotas
      .filter((q) => subjects.includes(q.subjectCode))
      .reduce((s, q) => s + quotaQuestionCount(q), 0);
  const code = (i: number) => `Q${String(i).padStart(2, "0")}`;
  const out: Part3Option[] = combos.map((c, i) => ({
    code: code(i + 1),
    label: `${c.map((s) => SHORT[s]).join(" - ")} (TỰ CHỌN)`,
    subjects: c,
    questionCount: countOf(c),
  }));
  if (present.has("ENGLISH")) {
    out.push({
      code: code(out.length + 1),
      label: SHORT.ENGLISH,
      subjects: ["ENGLISH"],
      questionCount: countOf(["ENGLISH"]),
    });
  }
  return out;
}

/** Ti le theo cap HSA: NB = cap 1; TH + VD = cap 2; VDC = cap 3. Chi tinh cau don co muc do. */
export function levelDistribution(part: PartDraft) {
  let l1 = 0;
  let l2 = 0;
  let l3 = 0;
  let any = 0;
  for (const q of part.quotas) {
    const n = quotaQuestionCount(q);
    if (q.kind !== "SINGLE" || !q.difficulty) any += n;
    else if (q.difficulty === "RECOGNITION") l1 += n;
    else if (q.difficulty === "HIGH_APPLICATION") l3 += n;
    else l2 += n;
  }
  const classified = l1 + l2 + l3;
  const pct = (n: number) => (classified ? (n / classified) * 100 : 0);
  return { l1, l2, l3, any, classified, p1: pct(l1), p2: pct(l2), p3: pct(l3) };
}

export const LEVEL_TARGET = [20, 60, 20] as const;
/** Lech qua 5 diem phan tram so voi muc tieu 20/60/20 thi canh bao. */
export const levelOff = (actual: number, target: number) => Math.abs(actual - target) > 5;

export interface Check {
  ok: boolean;
  label: string;
}

/** Kiem tra phia FE (giong validate cua backend + rang buoc @Valid) de hien tom tat ✓/✗. */
export function validateBlueprint(b: {
  code: string;
  name: string;
  breakSeconds: number | null;
  parts: PartDraft[];
}): Check[] {
  const checks: Check[] = [
    { ok: /^[A-Z0-9_]{3,50}$/.test(b.code), label: "Mã gồm chữ in hoa, số, gạch dưới (3–50 ký tự)" },
    { ok: b.name.trim().length > 0 && b.name.length <= 255, label: "Có tên ma trận" },
    {
      ok: b.breakSeconds != null && b.breakSeconds >= 0 && b.breakSeconds <= 3600,
      label: "Thời gian nghỉ 0–3600 giây",
    },
    { ok: b.parts.length >= 1 && b.parts.length <= 3, label: "Có 1–3 phần thi" },
    {
      ok: b.parts.every((p, i) => p.partNo === i + 1),
      label: "Các phần đánh số liên tục từ 1",
    },
    {
      ok: b.parts.every(
        (p) =>
          p.title.trim() && p.durationMinutes != null && p.durationMinutes >= 1 && p.durationMinutes <= 300,
      ),
      label: "Mỗi phần có tên và thời lượng 1–300 phút",
    },
    {
      ok: b.parts.every((p) => p.quotas.length > 0),
      label: "Mỗi phần có ít nhất một định mức",
    },
    {
      ok: b.parts.every((p) =>
        p.quotas.every((q) => q.quantity != null && q.quantity >= 1 && q.quantity <= 200),
      ),
      label: "Số lượng mỗi định mức 1–200",
    },
    {
      ok: b.parts.every((p) =>
        p.quotas.every((q) =>
          q.kind === "CLUSTER" ? q.clusterSize != null && q.clusterSize >= 2 && q.clusterSize <= 10 : true,
        ),
      ),
      label: "Định mức chùm có 2–10 câu mỗi chùm",
    },
  ];
  return checks;
}
