import type { BlockKey, DraftItem, DraftSection, DraftWarning, LessonDraft, SectionItemInput } from "./types";

export const TEMPLATE_VERSION = "v1";

export const WARNING_LABEL: Record<string, string> = {
  SOURCE_NOT_FOUND: "Không tìm thấy trong tài liệu",
  SOURCE_MISSING: "Thiếu trích nguồn",
  EXAMPLE_MISMATCH: "Lệch đáp số",
  OUT_OF_SCOPE: "Có thể ngoài chương trình",
  VERBATIM: "Chép nguyên văn",
  DUPLICATE_LESSON: "Trùng bài đã có",
  STRUCTURE: "Sai số ý",
  NO_TEXT_LAYER: "Chưa đối chiếu nguồn",
  QUICK_CHECK_SHORT: "Thiếu câu tự kiểm tra",
  CHECK_SKIPPED: "Chưa kiểm tra",
};

/** 7 buoc job soan bai (progressDone / progressTotal = 7). */
export const LESSON_STEPS = [
  "Soạn theo khung",
  "Kiểm tra khung",
  "Đối chiếu nguồn",
  "Giải lại ví dụ",
  "Kiểm tra phạm vi",
  "Chép nguyên văn & trùng bài",
  "Chọn câu tự kiểm tra",
];

export const allWarnings = (s: DraftSection): DraftWarning[] => [
  ...s.warnings,
  ...s.items.flatMap((i) => i.warnings),
];
export const hasRed = (s: DraftSection) => allWarnings(s).some((w) => w.severity === "RED");

/** Khoi can bam Giu/Sua truoc khi xuat ban: bat buoc, hoac tuy chon co noi dung (QUICK_CHECK luon can). */
export const needsReview = (s: DraftSection) => s.key === "QUICK_CHECK" || s.required || s.items.length > 0;

export function reviewProgress(d: Pick<LessonDraft, "sections" | "review">) {
  const need = d.sections.filter(needsReview);
  return { done: need.filter((s) => d.review[s.key]).length, total: need.length };
}

export const IMAGE_RE = /\[Cần hình:([^\]]*)\]/;
export const countPlaceholders = (sections: DraftSection[]) =>
  sections.reduce(
    (n, s) =>
      n +
      s.items.reduce(
        (m, i) =>
          m + ([i.heading, i.content, i.solution].join("\n").match(/\[Cần hình:[^\]]*\]/g)?.length ?? 0),
        0,
      ),
    0,
  );

export const toInput = (i: DraftItem): SectionItemInput => ({
  heading: i.heading,
  content: i.content,
  level: i.level,
  solution: i.solution,
  answer: i.answer,
  sourceDoc: i.sourceDoc,
  sourcePage: i.sourcePage,
  sourceQuote: i.sourceQuote,
});

export const emptyItem = (): SectionItemInput => ({
  heading: "",
  content: "",
  level: "",
  solution: "",
  answer: "",
  sourceDoc: 0,
  sourcePage: 0,
  sourceQuote: "",
});

export const isExample = (k: BlockKey) => k === "EXAMPLES";
export const editable = (k: BlockKey) => k !== "QUICK_CHECK";

const LEVEL_VI: Record<string, string> = {
  RECOGNITION: "Nhận biết",
  COMPREHENSION: "Thông hiểu",
  APPLICATION: "Vận dụng",
  HIGH_APPLICATION: "Vận dụng cao",
};

/** Ban TS cua backend LessonMarkdown.render (dung cho du lieu gia va test quy uoc doc/ghi). */
export function renderSectionMarkdown(s: Pick<DraftSection, "key" | "items">): string {
  const out: string[] = [];
  const block = (h: string, c: string) => out.push(`### ${h.replace(/\n/g, " ")}\n\n${c}`);
  s.items.forEach((it, i) => {
    const heading = it.heading.trim();
    const content = it.content.trim();
    switch (s.key) {
      case "OBJECTIVES":
      case "TIPS":
        out.push(`- ${heading ? `**${heading}:** ` : ""}${content.replace(/\n/g, "\n  ")}`);
        break;
      case "KNOWLEDGE":
        block(heading || "Ghi nhớ", content);
        break;
      case "METHODS":
        block(`${i + 1}. ${heading || `Dạng ${i + 1}`}`, content);
        break;
      case "EXAMPLES": {
        let h = `Ví dụ ${i + 1}${heading ? `: ${heading}` : ""}`;
        if (LEVEL_VI[it.level]) h += ` · ${LEVEL_VI[it.level]}`;
        let body = content;
        if (it.solution.trim()) body += `\n\n**Lời giải.**\n\n${it.solution.trim()}`;
        if (it.answer.trim()) body += `\n\n**Đáp số:** ${it.answer.trim()}`;
        block(h, body);
        break;
      }
      case "MISTAKES":
        block(`Sai: ${heading || "…"}`, `**Đúng:** ${content}`);
        break;
      default:
        out.push(content);
    }
  });
  // danh sach lien tiep, khoi cach nhau dong trong
  return s.key === "OBJECTIVES" || s.key === "TIPS" ? out.join("\n") : out.join("\n\n");
}
