import type { ExamCurrentPassage, ExamCurrentQuestion } from "../types";

export type QuestionSegment =
  | { kind: "single"; question: ExamCurrentQuestion }
  | {
      kind: "cluster";
      passage: ExamCurrentPassage;
      questions: ExamCurrentQuestion[];
    };

/**
 * Gom danh sach cau hoi theo thu tu de thi:
 * - Cau don (passageId == null) giu nguyen dang single.
 * - Cac cau cung passageId lien tiep nhau (hoac cung nhom) gom thanh 1 khoi cluster.
 */
export function groupExamQuestions(
  questions: ExamCurrentQuestion[],
  passages: ExamCurrentPassage[],
): QuestionSegment[] {
  const passageMap = new Map(passages.map((p) => [p.id, p]));
  const segments: QuestionSegment[] = [];
  const clusterIndexByPassage = new Map<number, number>();

  for (const q of questions) {
    if (q.passageId == null) {
      segments.push({ kind: "single", question: q });
      continue;
    }

    const existingIdx = clusterIndexByPassage.get(q.passageId);
    if (existingIdx != null) {
      const seg = segments[existingIdx];
      if (seg.kind === "cluster") {
        seg.questions.push(q);
        continue;
      }
    }

    const passage = passageMap.get(q.passageId) ?? {
      id: q.passageId,
      title: null,
      content: "",
      numberFrom: q.number,
      numberTo: q.number,
    };

    const idx = segments.length;
    clusterIndexByPassage.set(q.passageId, idx);
    segments.push({
      kind: "cluster",
      passage,
      questions: [q],
    });
  }

  return segments;
}

/** Dinh dang mm:ss cho dong ho phong thi (75 phut -> 75:00). */
export function formatExamClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
