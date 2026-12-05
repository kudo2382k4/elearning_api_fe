import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setupServer } from "msw/node";
import { parseSectionBody } from "@/features/content/lesson-sections";
import { lessonAiHandlers } from "@/mocks/handlers/lesson-ai";
import { aigenHandlers } from "@/mocks/handlers/aigen";
import { adminHandlers, mockAdminLessons } from "@/mocks/handlers/admin";
import { countPlaceholders, needsReview, renderSectionMarkdown, reviewProgress } from "./config";
import { locateQuote } from "./components/draft-review-page";
import type { DraftItem, DraftSection, LessonDraft, LessonJob } from "./types";

const item = (p: Partial<DraftItem> & { content: string }): DraftItem => ({
  heading: "",
  level: "",
  solution: "",
  answer: "",
  sourceDoc: 0,
  sourcePage: 0,
  sourceQuote: "",
  warnings: [],
  ...p,
});

describe("quy ước Markdown của khối (khớp backend LessonMarkdown)", () => {
  it("đọc đúng body backend sinh ra", () => {
    // chuoi lay tu LessonMarkdownTest phia backend
    expect(
      parseSectionBody(
        "EXAMPLES",
        "### Ví dụ 1: Cơ bản · Vận dụng\n\nTính $\\log_2 8$.\n\n**Lời giải.**\n\nBằng 3.\n\n**Đáp số:** 3",
      ),
    ).toEqual([
      {
        heading: "Cơ bản",
        content: "Tính $\\log_2 8$.",
        level: "APPLICATION",
        solution: "Bằng 3.",
        answer: "3",
      },
    ]);
    expect(parseSectionBody("MISTAKES", "### Sai: Quên điều kiện\n\n**Đúng:** Luôn xét $b>0$.")).toEqual([
      { heading: "Quên điều kiện", content: "Luôn xét $b>0$." },
    ]);
    expect(parseSectionBody("OBJECTIVES", "- Nhận biết\n- Tính")).toEqual([
      { heading: "", content: "Nhận biết" },
      { heading: "", content: "Tính" },
    ]);
    expect(parseSectionBody("METHODS", "### 1. Đổi cơ số\n\n1. Bước")).toEqual([
      { heading: "Đổi cơ số", content: "1. Bước" },
    ]);
  });

  it("ghi rồi đọc lại giữ nguyên nội dung từng khối", () => {
    const sections: Pick<DraftSection, "key" | "items">[] = [
      {
        key: "OBJECTIVES",
        items: [item({ content: "Nhận biết" }), item({ heading: "Kỹ năng", content: "Tính\nnhanh" })],
      },
      { key: "KNOWLEDGE", items: [item({ heading: "Định nghĩa", content: "$a^c=b$\n\n- ý 1\n- ý 2" })] },
      {
        key: "METHODS",
        items: [item({ heading: "Dạng A", content: "1. B1\n2. B2" }), item({ content: "Không tên" })],
      },
      {
        key: "EXAMPLES",
        items: [
          item({ heading: "V1", content: "Đề 1", level: "RECOGNITION", solution: "Giải 1", answer: "3" }),
          item({ content: "Đề 2", solution: "Giải 2" }),
        ],
      },
      { key: "MISTAKES", items: [item({ heading: "Sai cách", content: "Đúng cách" })] },
      { key: "TIPS", items: [item({ content: "Mẹo 1" }), item({ content: "Mẹo 2" })] },
    ];
    for (const s of sections) {
      const parsed = parseSectionBody(s.key as never, renderSectionMarkdown(s));
      expect(parsed.map((p) => p.content)).toEqual(s.items.map((i) => i.content));
      if (s.key === "EXAMPLES") {
        expect(parsed[0]).toMatchObject({
          heading: "V1",
          level: "RECOGNITION",
          solution: "Giải 1",
          answer: "3",
        });
        expect(parsed[1]).toMatchObject({ heading: "", solution: "Giải 2" });
      }
      if (s.key === "METHODS") expect(parsed[1].heading).toBe("Dạng 2");
    }
  });

  it("bài sửa tay không theo quy ước vẫn hiện được", () => {
    expect(parseSectionBody("KNOWLEDGE", "Đoạn mở đầu\n\n### Hộp 1\nNội dung")).toEqual([
      { heading: "", content: "Đoạn mở đầu" },
      { heading: "Hộp 1", content: "Nội dung" },
    ]);
  });
});

describe("tiện ích trang duyệt", () => {
  it("tìm đoạn trích bỏ qua khác biệt khoảng trắng / hoa thường", () => {
    const text = "Bài 2.\nLogarit  cơ số a của b\nlà số c sao cho a^c = b.";
    const hit = locateQuote(text, "logarit cơ số a của b là số c");
    expect(hit).not.toBeNull();
    expect(text.slice(hit![0], hit![1])).toBe("Logarit  cơ số a của b\nlà số c");
    expect(locateQuote(text, "không có trong trang")).toBeNull();
  });

  it("đếm khối cần duyệt và ô hình", () => {
    const sections: DraftSection[] = [
      { key: "SUMMARY", title: "", required: true, items: [item({ content: "x" })], warnings: [] },
      { key: "MISTAKES", title: "", required: false, items: [], warnings: [] },
      {
        key: "TIPS",
        title: "",
        required: false,
        items: [item({ content: "[Cần hình: a (trang 1)] [Cần hình: b]" })],
        warnings: [],
      },
      { key: "QUICK_CHECK", title: "", required: true, items: [], warnings: [] },
    ];
    expect(sections.filter(needsReview).map((s) => s.key)).toEqual(["SUMMARY", "TIPS", "QUICK_CHECK"]);
    expect(reviewProgress({ sections, review: { SUMMARY: "KEPT", MISTAKES: "KEPT" } })).toEqual({
      done: 1,
      total: 3,
    });
    expect(countPlaceholders(sections)).toBe(2);
  });
});

describe("luồng dữ liệu giả: soạn → duyệt → xuất bản", () => {
  const server = setupServer(...lessonAiHandlers, ...aigenHandlers, ...adminHandlers);
  beforeAll(() => server.listen());
  afterAll(() => server.close());
  const B = `${globalThis.location.origin}/api/v1/admin/ai`;
  const call = async <T>(method: string, path: string, body?: unknown) => {
    const r = await fetch(B + path, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await r.json()) as { data: T; code: number; message: string };
    return { status: r.status, ...json };
  };

  it("chạy hết luồng với các chặn của backend", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const docs = await call<{ items: { id: number; subjectId: number | null; mimeType: string }[] }>(
      "GET",
      "/documents?subjectId=1&page=1&size=50",
    );
    const doc = docs.data.items.find((d) => d.mimeType === "application/pdf" && (d.subjectId ?? 1) === 1)!;
    const job = await call<LessonJob>("POST", "/lesson-jobs", {
      topicId: 34,
      documents: [{ documentId: doc.id, pageFrom: 1, pageTo: 3 }],
    });
    expect(job.status).toBe(201);
    expect(
      (await call("POST", "/lesson-jobs", { topicId: 34, documents: [{ documentId: doc.id }] })).code,
    ).toBe(7015);

    vi.setSystemTime(Date.now() + 12_000);
    const done = await call<LessonJob>("GET", `/lesson-jobs/${job.data.id}`);
    expect(done.data.status).toBe("DONE");
    const id = done.data.draftId!;

    let d = (await call<LessonDraft>("GET", `/lesson-drafts/${id}`)).data;
    expect(d.sections.map((s) => s.key)).toEqual([
      "SUMMARY",
      "OBJECTIVES",
      "KNOWLEDGE",
      "METHODS",
      "EXAMPLES",
      "MISTAKES",
      "TIPS",
      "QUICK_CHECK",
    ]);
    expect(d.publishable).toBe(false);
    expect(
      (await call("POST", `/lesson-drafts/${id}/sections/KNOWLEDGE/review`, { state: "KEPT" })).code,
    ).toBe(7017);

    for (const k of [
      "SUMMARY",
      "OBJECTIVES",
      "KNOWLEDGE",
      "METHODS",
      "EXAMPLES",
      "MISTAKES",
      "TIPS",
      "QUICK_CHECK",
    ]) {
      d = (
        await call<LessonDraft>("POST", `/lesson-drafts/${id}/sections/${k}/review`, {
          state: "KEPT",
          acknowledgeWarnings: true,
        })
      ).data;
    }
    expect(d.blockers).toEqual(["Còn 1 ô [Cần hình] chưa tải ảnh"]);
    expect((await call("POST", `/lesson-drafts/${id}/publish`)).code).toBe(7014);

    const knowledge = d.sections.find((s) => s.key === "KNOWLEDGE")!;
    const items = knowledge.items.map((i) => ({
      ...i,
      content: i.content.replace(/\[Cần hình:[^\]]*\]/, "![đồ thị](https://x/y.png)"),
    }));
    d = (await call<LessonDraft>("PUT", `/lesson-drafts/${id}/sections/KNOWLEDGE`, { items })).data;
    expect(d.review.KNOWLEDGE).toBe("EDITED");
    expect(d.publishable).toBe(true);

    const pub = await call<LessonDraft>("POST", `/lesson-drafts/${id}/publish`);
    expect(pub.data.status).toBe("PUBLISHED");
    const lesson = mockAdminLessons()[pub.data.publishedLessonId!];
    expect(lesson.templateVersion).toBe("v1");
    expect(lesson.materials.map((m) => m.sectionKey)).toEqual([
      "OBJECTIVES",
      "KNOWLEDGE",
      "METHODS",
      "EXAMPLES",
      "MISTAKES",
      "TIPS",
    ]);
    expect(parseSectionBody("EXAMPLES", lesson.materials[3].body)[1]).toMatchObject({
      level: "COMPREHENSION",
      answer: "1.5",
    });
    vi.useRealTimers();
  });
});
