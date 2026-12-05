import type { Material, SectionKey } from "./types";

/**
 * Doc body Markdown cua hoc lieu theo khung (backend LessonMarkdown) thanh tung y de ve dung kieu khoi.
 * Quy uoc: OBJECTIVES/TIPS la danh sach "- ..."; KNOWLEDGE/METHODS/EXAMPLES/MISTAKES moi y mot "### tieu de";
 * vi du co dong "**Lời giải.**" (phan sau la loi giai, thu gon) va "**Đáp số:** ..." ; loi sai "### Sai: ..." + "**Đúng:** ...".
 * Admin sua tay khong dung quy uoc van hien duoc (phan khong co tieu de thanh mot y "intro").
 */
export interface SectionItemView {
  heading: string;
  content: string;
  level?: string;
  solution?: string;
  answer?: string;
}

export const LEVEL_LABEL: Record<string, string> = {
  RECOGNITION: "Nhận biết",
  COMPREHENSION: "Thông hiểu",
  APPLICATION: "Vận dụng",
  HIGH_APPLICATION: "Vận dụng cao",
};
const LABEL_TO_LEVEL = Object.fromEntries(Object.entries(LEVEL_LABEL).map(([k, v]) => [v, k]));

export const SOLUTION_MARK = "**Lời giải.**";
export const IMAGE_PLACEHOLDER = /\[Cần hình:[^\]]*\]/g;

/** Tach cac khoi "### ..." (dong tieu de cap 3 dau dong). */
function splitByHeading(body: string): { heading: string; content: string }[] {
  const out: { heading: string; content: string }[] = [];
  let cur: { heading: string; lines: string[] } | null = null;
  const intro: string[] = [];
  for (const line of body.split("\n")) {
    const m = /^###\s+(.+?)\s*$/.exec(line);
    if (m) {
      if (cur) out.push({ heading: cur.heading, content: cur.lines.join("\n").trim() });
      cur = { heading: m[1], lines: [] };
    } else if (cur) cur.lines.push(line);
    else intro.push(line);
  }
  if (cur) out.push({ heading: cur.heading, content: cur.lines.join("\n").trim() });
  const pre = intro.join("\n").trim();
  return pre ? [{ heading: "", content: pre }, ...out] : out;
}

export function parseSectionBody(key: SectionKey | null | undefined, body: string | null): SectionItemView[] {
  const text = (body ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  if (key === "OBJECTIVES" || key === "TIPS") {
    const items: SectionItemView[] = [];
    let cur: string[] | null = null;
    const rest: string[] = [];
    for (const line of text.split("\n")) {
      if (/^[-*]\s+/.test(line)) {
        if (cur) items.push(toBullet(cur.join("\n")));
        cur = [line.replace(/^[-*]\s+/, "")];
      } else if (cur && /^\s+\S/.test(line)) cur.push(line.trim());
      else if (cur && !line.trim()) continue;
      else rest.push(line);
    }
    if (cur) items.push(toBullet(cur.join("\n")));
    return rest.join("\n").trim() ? [{ heading: "", content: rest.join("\n").trim() }, ...items] : items;
  }
  const blocks = splitByHeading(text);
  if (key === "EXAMPLES") {
    return blocks.map((b) => {
      let heading = b.heading;
      let level: string | undefined;
      const lm = /\s·\s([^·]+)$/.exec(heading);
      if (lm && LABEL_TO_LEVEL[lm[1].trim()]) {
        level = LABEL_TO_LEVEL[lm[1].trim()];
        heading = heading.slice(0, lm.index);
      }
      let content = b.content;
      let solution: string | undefined;
      let answer: string | undefined;
      const am = /\n?\*\*Đáp số:\*\*\s*(.+)\s*$/.exec(content);
      if (am) {
        answer = am[1].trim();
        content = content.slice(0, am.index).trim();
      }
      const si = content.indexOf(SOLUTION_MARK);
      if (si >= 0) {
        solution = content.slice(si + SOLUTION_MARK.length).trim();
        content = content.slice(0, si).trim();
      }
      heading = heading.replace(/^Ví dụ \d+:?\s*/, "");
      return { heading, content, level, solution, answer };
    });
  }
  if (key === "MISTAKES") {
    return blocks.map((b) => ({
      heading: b.heading.replace(/^Sai:\s*/, ""),
      content: b.content.replace(/^\*\*Đúng:\*\*\s*/, ""),
    }));
  }
  if (key === "METHODS") {
    return blocks.map((b) => ({ heading: b.heading.replace(/^\d+\.\s*/, ""), content: b.content }));
  }
  return blocks;
}

function toBullet(s: string): SectionItemView {
  const m = /^\*\*(.+?):\*\*\s*([\s\S]*)$/.exec(s);
  return m ? { heading: m[1], content: m[2] } : { heading: "", content: s };
}

/** Bai co it nhat mot hoc lieu theo khung -> ve theo khung. */
export const isStructured = (materials: Material[]) =>
  materials.some((m) => m.sectionKey && m.sectionKey !== "REFERENCES");
