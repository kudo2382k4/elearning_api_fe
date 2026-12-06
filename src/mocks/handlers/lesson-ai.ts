import { http, HttpResponse } from "msw";
import type { LessonDetail, Material, SectionKey } from "@/features/content/types";
import { renderSectionMarkdown } from "@/features/lesson-ai/config";
import type {
  BlockKey,
  CreateLessonJobRequest,
  DraftItem,
  DraftSection,
  DraftSource,
  DraftWarning,
  LessonDraft,
  LessonDraftSummary,
  LessonJob,
  PreviousLesson,
  SectionItemInput,
  SubjectGroup,
} from "@/features/lesson-ai/types";
import { ADMIN_ID } from "../fixtures/admin";
import { mockAdminLessons, mockAdminNextId, mockAdminSave, mockAdminSubjects, mockTopicInfo } from "./admin";
import { budgetNumbers, lessonUsage, mockAiDisabled, mockAiDocuments } from "./aigen";
import { mockApprovedQuestions } from "./practice";

/**
 * Du lieu gia AI soan / chuan hoa bai hoc (/api/v1/admin/ai/lesson-*), hinh dang khop backend.
 * Kich ban thu nhanh:
 * - Soan bai: Dang cho (1.5s) -> Dang soan (4s) -> Dang kiem tra (4s) -> ban nhap READY.
 * - Ban nhap co san 2 canh bao do (trich nguon khong khop, lech dap so), 1 canh bao vang va 1 o "[Can hinh]".
 * - Ghi chu co chu "loi" -> job loi (thu "Chay lai").
 * - Soan lai mot khoi: ~3s.
 * - Xoa du lieu gia: localStorage.removeItem("mock:lesson-ai-db").
 */
const ok = <T>(data: T, message = "Thao tác thành công", status = 200) =>
  HttpResponse.json({ code: status, message, data }, { status });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });

const KEY = "mock:lesson-ai-db";
const BUDGET = 30;
const VERSION = "v1";

interface MockDraft {
  id: number;
  topicId: number;
  lessonId: number | null;
  jobId: number;
  title: string;
  status: LessonDraft["status"];
  group: SubjectGroup;
  sections: DraftSection[];
  review: LessonDraft["review"];
  warnings: DraftWarning[];
  quick: number[];
  previous:
    | (Omit<PreviousLesson, "materials"> & {
        id: number;
        quickCheckQuestionIds: number[];
        materials: Material[];
      })
    | null;
  createdAt: string;
  updatedAt: string;
  reviewedBy: number | null;
  publishedLessonId: number | null;
  publishedAt: string | null;
}

interface LessonAiDb {
  seq: number;
  jobs: LessonJob[];
  drafts: MockDraft[];
}

const read = <T>(k: string): T | null => {
  try {
    const raw = globalThis.localStorage?.getItem(k);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};
const write = (k: string, v: unknown) => {
  try {
    globalThis.localStorage?.setItem(k, JSON.stringify(v));
  } catch {
    // bo qua
  }
};
const now = () => new Date().toISOString();

let db: LessonAiDb | null = null;
const getDb = (): LessonAiDb => (db ??= read<LessonAiDb>(KEY) ?? seed());
const save = () => write(KEY, db);
const nextId = () => ++getDb().seq;
const usd = (v: number | string) => Number(v) || 0;
const ACTIVE = ["QUEUED", "RUNNING", "VALIDATING"];
const monthOf = (iso: string) => iso.slice(0, 7);

lessonUsage.get = () => {
  const month = monthOf(now());
  const jobs = getDb().jobs.filter((j) => monthOf(j.createdAt) === month);
  return {
    spent: Math.round(jobs.reduce((n, j) => n + usd(j.costUsd), 0) * 10_000) / 10_000,
    pending:
      Math.round(
        getDb()
          .jobs.filter((j) => ACTIVE.includes(j.status))
          .reduce((n, j) => n + usd(j.estimatedCostUsd), 0) * 10_000,
      ) / 10_000,
    jobs: jobs.length,
  };
};

// ---------------- khung ----------------

const groupOf = (code: string | undefined): SubjectGroup =>
  code === "BIOLOGY" || code === "HISTORY" || code === "GEOGRAPHY"
    ? "SOCIAL"
    : code === "LITERATURE" || code === "ENGLISH"
      ? "LANGUAGE"
      : "STEM";

const VARIANT: Record<SubjectGroup, [string, string, string]> = {
  STEM: ["Kiến thức cần nhớ", "Phương pháp giải từng dạng", "Ví dụ có lời giải"],
  SOCIAL: ["Kiến thức trọng tâm", "Cách trả lời các dạng câu hỏi", "Ví dụ phân tích câu hỏi"],
  LANGUAGE: ["Kiến thức nền", "Chiến lược làm bài", "Đoạn mẫu có phân tích"],
};

const BLOCKS: {
  key: BlockKey;
  title: (g: SubjectGroup) => string;
  required: boolean;
  min: number;
  max: number;
}[] = [
  { key: "SUMMARY", title: () => "Tóm tắt", required: true, min: 1, max: 1 },
  { key: "OBJECTIVES", title: () => "Mục tiêu bài học", required: true, min: 2, max: 4 },
  { key: "KNOWLEDGE", title: (g) => VARIANT[g][0], required: true, min: 1, max: 12 },
  { key: "METHODS", title: (g) => VARIANT[g][1], required: true, min: 1, max: 5 },
  { key: "EXAMPLES", title: (g) => VARIANT[g][2], required: true, min: 2, max: 4 },
  { key: "MISTAKES", title: () => "Lỗi sai thường gặp", required: false, min: 2, max: 5 },
  { key: "TIPS", title: () => "Mẹo làm bài HSA", required: false, min: 1, max: 5 },
  { key: "QUICK_CHECK", title: () => "Tự kiểm tra nhanh", required: true, min: 0, max: 0 },
];

const MATERIAL_KEY: Partial<Record<BlockKey, SectionKey>> = {
  OBJECTIVES: "OBJECTIVES",
  KNOWLEDGE: "KNOWLEDGE",
  METHODS: "METHODS",
  EXAMPLES: "EXAMPLES",
  MISTAKES: "MISTAKES",
  TIPS: "TIPS",
};

// ---------------- noi dung gia ----------------

const QUOTE = "Logarit cơ số a của b là số c sao cho a mũ c bằng b";
const it = (p: Partial<DraftItem> & { content: string }): DraftItem => ({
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

function generate(
  topicName: string,
  group: SubjectGroup,
  page: number,
): { title: string; sections: DraftSection[] } {
  const src = (p = page) => ({ sourceDoc: 1, sourcePage: p, sourceQuote: QUOTE });
  const items: Record<BlockKey, DraftItem[]> = {
    SUMMARY: [
      it({
        content: `Nắm định nghĩa, tính chất và cách vận dụng ${topicName.toLowerCase()} — dạng câu nhận biết, thông hiểu thường gặp trong đề HSA.`,
      }),
    ],
    OBJECTIVES: [
      it({ content: `Nhận biết định nghĩa và điều kiện xác định trong chuyên đề ${topicName}.` }),
      it({ content: "Tính được giá trị biểu thức bằng các tính chất cơ bản." }),
      it({ content: "Vận dụng công thức đổi cơ số để giải bài toán quen thuộc." }),
    ],
    KNOWLEDGE: [
      it({
        heading: "Định nghĩa logarit",
        content:
          "Với $a > 0,\\ a \\ne 1$ và $b > 0$:\n\n$$\\log_a b = c \\iff a^c = b$$\n\nĐiều kiện: cơ số dương khác 1, biểu thức dưới dấu log dương.",
        ...src(),
      }),
      it({
        heading: "Công thức đổi cơ số",
        content: "$$\\log_a b = \\dfrac{\\log_c b}{\\log_c a}\\quad (0 < c \\ne 1)$$",
        ...src(),
        sourceQuote: "Công thức này được chứng minh bằng tích phân Riemann",
        warnings: [
          {
            severity: "RED",
            code: "SOURCE_NOT_FOUND",
            message: `Không tìm thấy đoạn trích trong tài liệu (trang ${page}, độ khớp 41%)`,
          },
        ],
      }),
      it({
        heading: "Đồ thị hàm số logarit",
        content: `Hàm $y = \\log_a x$ đồng biến khi $a > 1$, nghịch biến khi $0 < a < 1$.\n\n[Cần hình: đồ thị y = log_2 x và y = log_{1/2} x (trang ${page + 1})]`,
        ...src(page + 1),
      }),
    ],
    METHODS: [
      it({
        heading: "Đưa về cùng cơ số",
        content:
          "Cách nhận dạng: các cơ số là lũy thừa của cùng một số.\n\n1. Viết mọi cơ số dưới dạng $a^k$.\n2. Dùng $\\log_{a^k} b = \\frac{1}{k}\\log_a b$.\n3. Rút gọn và kết luận.",
        ...src(),
      }),
      it({
        heading: "Dùng công thức đổi cơ số",
        content:
          "Cách nhận dạng: cơ số không cùng họ lũy thừa.\n\n1. Chọn cơ số chung (thường là 10 hoặc $e$).\n2. Áp dụng công thức đổi cơ số.\n3. Bấm máy tính kiểm tra.",
        ...src(),
      }),
    ],
    EXAMPLES: [
      it({
        heading: "Tính trực tiếp",
        content: "Tính $\\log_2 32$.",
        level: "RECOGNITION",
        solution: "$32 = 2^5$ nên $\\log_2 32 = 5$.",
        answer: "5",
        ...src(),
      }),
      it({
        heading: "Đổi cơ số",
        content: "Tính $\\log_4 8$.",
        level: "COMPREHENSION",
        solution: "$\\log_4 8 = \\dfrac{\\log_2 8}{\\log_2 4} = \\dfrac{3}{2}$.",
        answer: "1.5",
        ...src(),
      }),
      it({
        heading: "Kết hợp tính chất",
        content: "Cho $\\log_3 2 = a$. Biểu diễn $\\log_3 18$ theo $a$.",
        level: "APPLICATION",
        solution: "$\\log_3 18 = \\log_3 (9 \\cdot 2) = 2 + a$.",
        answer: "a + 3",
        ...src(),
        warnings: [
          {
            severity: "RED",
            code: "EXAMPLE_MISMATCH",
            message: 'Giải lại độc lập ra "2 + a", khác đáp số "a + 3" (nghi sai)',
          },
        ],
      }),
    ],
    MISTAKES: [
      it({
        heading: "Quên điều kiện cơ số khác 1",
        content: "Luôn kiểm tra $0 < a \\ne 1$ trước khi biến đổi.",
      }),
      it({
        heading: "Viết $\\log_a(b + c) = \\log_a b + \\log_a c$",
        content: "Chỉ có $\\log_a(bc) = \\log_a b + \\log_a c$ với $b, c > 0$.",
      }),
    ],
    TIPS: [
      it({
        content: "Gặp câu hỏi tính giá trị, bấm máy với chức năng log tự chọn cơ số để loại nhanh phương án.",
        warnings: [
          {
            severity: "YELLOW",
            code: "OUT_OF_SCOPE",
            message: "Có thể ngoài chương trình: mẹo phụ thuộc loại máy",
          },
        ],
      }),
    ],
    QUICK_CHECK: [],
  };
  return {
    title: `${topicName} — lý thuyết trọng tâm`,
    sections: BLOCKS.map((b) => ({
      key: b.key,
      title: b.title(group),
      required: b.required,
      items: items[b.key],
      warnings: [],
    })),
  };
}

function seed(): LessonAiDb {
  return { seq: 9000, jobs: [], drafts: [] };
}

// ---------------- tien trinh job ----------------

const STEP_MS = { queued: 1500, running: 4000, validating: 4000, section: 3000 };

function advance(j: LessonJob) {
  if (!ACTIVE.includes(j.status)) return;
  const t = Date.now() - Date.parse(j.createdAt);
  if (j.mode === "SECTION") {
    if (t < STEP_MS.queued) return;
    j.status = "RUNNING";
    j.startedAt ??= now();
    j.progressTotal = 3;
    j.progressDone = Math.min(2, Math.floor(((t - STEP_MS.queued) / STEP_MS.section) * 3));
    if (t >= STEP_MS.queued + STEP_MS.section) finishSection(j);
    return;
  }
  if (t < STEP_MS.queued) return;
  j.startedAt ??= now();
  j.progressTotal = 7;
  const run = t - STEP_MS.queued;
  if (run < STEP_MS.running) {
    j.status = "RUNNING";
    j.progressDone = run > STEP_MS.running / 2 ? 1 : 0;
    return;
  }
  if (j.note?.toLowerCase().includes("loi")) {
    j.status = "FAILED";
    j.error = "Bài AI soạn không đúng khung sau 2 lần: Thiếu khối bắt buộc EXAMPLES";
    j.finishedAt = now();
    j.costUsd = Math.round(usd(j.estimatedCostUsd) * 0.7 * 10_000) / 10_000;
    return;
  }
  const v = run - STEP_MS.running;
  if (v < STEP_MS.validating) {
    j.status = "VALIDATING";
    j.progressDone = 2 + Math.floor((v / STEP_MS.validating) * 5);
    return;
  }
  finishLesson(j);
}

function finishLesson(j: LessonJob) {
  const info = mockTopicInfo(j.topicId!);
  const group = groupOf(info?.subject.code);
  const page = j.documents[0]?.pageFrom ?? 1;
  const g = generate(info?.node.name ?? "Chuyên đề", group, page);
  const quick = mockApprovedQuestions(j.topicId!)
    .slice(0, 5)
    .map((q) => q.questionId);
  const qc = g.sections.find((s) => s.key === "QUICK_CHECK")!;
  if (quick.length < 3) {
    qc.warnings.push({
      severity: "YELLOW",
      code: "QUICK_CHECK_SHORT",
      message: `Chuyên đề mới có ${quick.length} câu đã duyệt dùng được (cần 3–5). Nên chạy AI sinh câu hỏi cho chuyên đề này.`,
    });
  }
  let previous: MockDraft["previous"] = null;
  let title = g.title;
  const warnings: DraftWarning[] = [];
  if (j.mode === "NORMALIZE") {
    const old = mockAdminLessons()[j.lessonId!];
    if (old) {
      title = old.title;
      previous = {
        id: old.id,
        title: old.title,
        summary: old.summary,
        templateVersion: old.templateVersion ?? null,
        quickCheckQuestionIds: old.quickCheckQuestionIds ?? [],
        materials: structuredClone(old.materials),
      };
      // nguon = bai cu: trich nguon tro toi hoc lieu 1
      g.sections.forEach((s) =>
        s.items.forEach((i) => i.sourceDoc && ((i.sourcePage = 1), (i.sourceQuote = QUOTE))),
      );
    }
  } else {
    const docs = mockAiDocuments();
    if (j.documents.some((d) => !docs.find((x) => x.id === d.documentId)?.hasTextLayer)) {
      warnings.push({
        severity: "YELLOW",
        code: "NO_TEXT_LAYER",
        message:
          "Có tài liệu là ảnh hoặc bản scan: chưa đối chiếu trích nguồn tự động, hãy so với trang nguồn bằng mắt",
      });
    }
  }
  const d: MockDraft = {
    id: nextId(),
    topicId: j.topicId!,
    lessonId: j.lessonId,
    jobId: j.id,
    title,
    status: "READY",
    group,
    sections: g.sections,
    review: {},
    warnings,
    quick,
    previous,
    createdAt: now(),
    updatedAt: now(),
    reviewedBy: null,
    publishedLessonId: null,
    publishedAt: null,
  };
  getDb().drafts.push(d);
  Object.assign(j, {
    status: "DONE",
    progressDone: 7,
    draftId: d.id,
    finishedAt: now(),
    costUsd: Math.round(usd(j.estimatedCostUsd) * 0.9 * 10_000) / 10_000,
  });
}

function finishSection(j: LessonJob) {
  const d = getDb().drafts.find((x) => x.id === j.draftId);
  Object.assign(j, { status: "DONE", progressDone: 3, finishedAt: now(), costUsd: 0.035 });
  if (!d || d.status !== "READY") return;
  const s = d.sections.find((x) => x.key === j.sectionKey);
  if (!s) return;
  const note = j.note ? ` (theo yêu cầu: ${j.note})` : "";
  if (s.key === "SUMMARY") {
    s.items = [
      it({ content: `Bản tóm tắt mới${note}: định nghĩa, tính chất và cách tính nhanh trong đề HSA.` }),
    ];
  } else if (s.key === "EXAMPLES") {
    s.items = [
      ...s.items.slice(0, 2).map((x) => ({ ...x, warnings: [] })),
      it({
        heading: "Vận dụng cao",
        content: "Cho $a = \\log_2 3$, $b = \\log_3 5$. Tính $\\log_{10} 15$ theo $a, b$.",
        level: "HIGH_APPLICATION",
        solution: "$\\log_{10} 15 = \\dfrac{\\log_2 15}{\\log_2 10} = \\dfrac{a + ab}{1 + ab}$.",
        answer: "(a + ab)/(1 + ab)",
        sourceDoc: 1,
        sourcePage: 1,
        sourceQuote: QUOTE,
      }),
    ];
  } else {
    s.items = s.items.map((x, i) => ({
      ...x,
      content: i === 0 ? `${x.content}\n\n_Đã soạn lại${note}._` : x.content,
      warnings: [],
    }));
    if (!s.items.length) s.items = [it({ content: `Nội dung mới cho khối${note}.` })];
  }
  s.warnings = [];
  delete d.review[s.key];
  d.updatedAt = now();
}

function advanceAll() {
  let changed = false;
  for (const j of getDb().jobs) {
    const before = j.status + j.progressDone;
    advance(j);
    if (before !== j.status + j.progressDone) changed = true;
  }
  if (changed) save();
}

// ---------------- doc ----------------

function blockers(d: MockDraft): string[] {
  const out: string[] = [];
  let pending = 0;
  for (const s of d.sections) {
    if (s.required && s.key !== "QUICK_CHECK" && !s.items.length) out.push(`Khối "${s.title}" đang trống`);
    const needs = s.key === "QUICK_CHECK" || s.required || s.items.length > 0;
    if (needs && !d.review[s.key]) pending++;
  }
  if (pending) out.push(`Còn ${pending} khối chưa bấm Giữ hoặc Sửa`);
  const images = d.sections.reduce(
    (n, s) =>
      n +
      s.items.reduce(
        (m, i) => m + ([i.content, i.solution].join("\n").match(/\[Cần hình:[^\]]*\]/g)?.length ?? 0),
        0,
      ),
    0,
  );
  if (images) out.push(`Còn ${images} ô [Cần hình] chưa tải ảnh`);
  if (getDb().jobs.some((j) => j.draftId === d.id && j.mode === "SECTION" && ACTIVE.includes(j.status)))
    out.push("Đang có khối được AI soạn lại");
  return out;
}

function toDraft(d: MockDraft): LessonDraft {
  const info = mockTopicInfo(d.topicId);
  const job = getDb().jobs.find((j) => j.id === d.jobId);
  const bank = mockApprovedQuestions(d.topicId);
  const latest = new Map<string, LessonJob>();
  getDb()
    .jobs.filter((j) => j.draftId === d.id && j.mode === "SECTION")
    .sort((a, b) => b.id - a.id)
    .forEach((j) => !latest.has(j.sectionKey!) && latest.set(j.sectionKey!, j));
  const b = d.status === "READY" ? blockers(d) : [];
  return {
    id: d.id,
    topicId: d.topicId,
    topicName: info?.node.name ?? null,
    topicPath: info ? [info.subject.name, ...info.path.map((p) => p.name)].join(" › ") : null,
    subjectId: info?.subject.id ?? null,
    subjectCode: info?.subject.code ?? null,
    lessonId: d.lessonId,
    jobId: d.jobId,
    jobMode: job?.mode ?? null,
    title: d.title,
    status: d.status,
    templateVersion: VERSION,
    subjectGroup: d.group,
    sections: d.sections,
    review: d.review,
    warnings: d.warnings,
    quickCheck: d.quick.map((id) => bank.find((q) => q.questionId === id)).filter((q) => !!q),
    documents: job?.documents ?? [],
    sectionJobs: [...latest.values()].map((j) => ({
      sectionKey: j.sectionKey!,
      jobId: j.id,
      status: j.status,
      error: j.error,
    })),
    previous: d.previous
      ? {
          title: d.previous.title,
          summary: d.previous.summary,
          templateVersion: d.previous.templateVersion,
          materials: d.previous.materials.map((m) => ({
            type: m.type,
            title: m.title ?? "",
            url: m.url,
            body: m.body,
            sectionKey: m.sectionKey ?? null,
          })),
        }
      : null,
    publishable: d.status === "READY" && b.length === 0,
    blockers: b,
    createdBy: ADMIN_ID,
    reviewedBy: d.reviewedBy,
    publishedLessonId: d.publishedLessonId,
    publishedAt: d.publishedAt,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

function toSummary(d: MockDraft): LessonDraftSummary {
  const all = [
    ...d.warnings,
    ...d.sections.flatMap((s) => [...s.warnings, ...s.items.flatMap((i) => i.warnings)]),
  ];
  const need = d.sections.filter((s) => s.key === "QUICK_CHECK" || s.required || s.items.length > 0);
  const red = all.filter((w) => w.severity === "RED").length;
  return {
    id: d.id,
    topicId: d.topicId,
    lessonId: d.lessonId,
    jobId: d.jobId,
    title: d.title,
    status: d.status,
    templateVersion: VERSION,
    keptCount: need.filter((s) => d.review[s.key]).length,
    reviewCount: need.length,
    redWarnings: red,
    yellowWarnings: all.length - red,
    createdBy: ADMIN_ID,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    publishedLessonId: d.publishedLessonId,
  };
}

function sourcesOf(d: MockDraft): DraftSource[] {
  const job = getDb().jobs.find((j) => j.id === d.jobId);
  if (job?.mode === "NORMALIZE" && d.previous) {
    const texts = d.previous.materials
      .filter((m) => m.type === "TEXT" && m.body?.trim())
      .sort((a, b) => a.displayOrder - b.displayOrder);
    return [
      {
        position: 1,
        kind: "LESSON",
        documentId: null,
        title: d.previous.title,
        mimeType: "text/markdown",
        hasTextLayer: true,
        pageFrom: null,
        pageTo: null,
        pages: texts.map((m, i) => ({
          pageNo: i + 1,
          title: m.title,
          text: (i === 0 ? `${QUOTE}, kí hiệu log_a b.\n\n` : "") + (m.body ?? ""),
        })),
      },
    ];
  }
  const docs = mockAiDocuments();
  return (job?.documents ?? []).map((jd) => {
    const doc = docs.find((x) => x.id === jd.documentId);
    const from = jd.pageFrom ?? 1;
    const to = jd.pageTo ?? doc?.pageCount ?? 1;
    const pdf = doc?.mimeType === "application/pdf";
    return {
      position: jd.position,
      kind: "DOCUMENT" as const,
      documentId: jd.documentId,
      title: jd.title,
      mimeType: doc?.mimeType ?? "application/pdf",
      hasTextLayer: !!doc?.hasTextLayer && pdf,
      pageFrom: pdf ? from : null,
      pageTo: pdf ? to : null,
      pages:
        pdf && doc?.hasTextLayer
          ? Array.from({ length: Math.min(to - from + 1, 12) }, (_, k) => ({
              pageNo: from + k,
              title: null,
              text:
                k === 0
                  ? `Bài 2. Logarit\n\n1. Định nghĩa. Cho hai số dương a, b với a ≠ 1. ${QUOTE}, kí hiệu log_a b.\nVí dụ: log_2 8 = 3 vì 2^3 = 8.\n\n2. Tính chất. log_a 1 = 0; log_a a = 1; a^(log_a b) = b.`
                  : `Trang ${from + k} — ${jd.title}.\nCông thức đổi cơ số: log_a b = log_c b / log_c a (0 < c ≠ 1).\nHàm số y = log_a x đồng biến khi a > 1 và nghịch biến khi 0 < a < 1. Đồ thị đi qua điểm (1; 0).`,
            }))
          : [],
    };
  });
}

// ---------------- tao job ----------------

function estimateFor(pages: number) {
  return Math.round((0.12 + pages * 0.022) * 10_000) / 10_000;
}
function normalizeCost(l: LessonDetail) {
  const chars = l.materials.filter((m) => m.type === "TEXT").reduce((n, m) => n + (m.body?.length ?? 0), 0);
  return Math.round((0.16 + (chars / 3 / 1_000_000) * 2) * 10_000) / 10_000;
}
function estimateResponse(jobCount: number, pages: number, lessonIds: number[], cost: number) {
  const { spent, pending } = budgetNumbers();
  return {
    jobCount,
    pages,
    lessonIds,
    estimatedCostUsd: cost,
    monthSpentUsd: spent,
    pendingUsd: pending,
    budgetUsd: BUDGET,
    withinBudget: spent + pending + cost <= BUDGET,
  };
}

function newJob(p: Partial<LessonJob> & Pick<LessonJob, "mode" | "topicId">): LessonJob {
  return {
    id: nextId(),
    status: "QUEUED",
    lessonId: null,
    draftId: null,
    sectionKey: null,
    note: null,
    documents: [],
    progressDone: 0,
    progressTotal: 0,
    estimatedCostUsd: 0.3,
    costUsd: 0,
    error: null,
    requestedBy: ADMIN_ID,
    createdAt: now(),
    startedAt: null,
    finishedAt: null,
    ...p,
  };
}

function planLesson(b: CreateLessonJobRequest) {
  const info = mockTopicInfo(b.topicId);
  if (!info) return { error: fail(404, 2002, "Không tìm thấy chuyên đề") };
  if (!b.documents?.length) return { error: fail(400, 1001, "Chọn ít nhất 1 tài liệu") };
  if (b.documents.length > 3) return { error: fail(400, 1001, "Tối đa 3 tài liệu cho một bài") };
  const docs = mockAiDocuments();
  let pages = 0;
  const ranges: LessonJob["documents"] = [];
  for (const [i, r] of b.documents.entries()) {
    const d = docs.find((x) => x.id === r.documentId);
    if (!d) return { error: fail(404, 7001, "Không tìm thấy tài liệu") };
    if (d.subjectId && d.subjectId !== info.subject.id)
      return { error: fail(400, 7010, `Tài liệu "${d.title}" thuộc môn khác với chuyên đề`) };
    const pdf = d.mimeType === "application/pdf";
    const from = pdf ? (r.pageFrom ?? 1) : null;
    const to = pdf ? (r.pageTo ?? d.pageCount) : null;
    if (pdf && (from! > to! || to! > d.pageCount))
      return {
        error: fail(
          400,
          7010,
          `Khoảng trang của "${d.title}" không hợp lệ (tài liệu có ${d.pageCount} trang)`,
        ),
      };
    pages += pdf ? to! - from! + 1 : 1;
    ranges.push({ position: i + 1, documentId: d.id, title: d.title, pageFrom: from, pageTo: to });
  }
  if (pages > 40)
    return {
      error: fail(
        400,
        7010,
        `Mỗi bài chỉ gửi tối đa 40 trang (đang chọn ${pages}), hãy thu hẹp khoảng trang`,
      ),
    };
  return { info, pages, ranges, cost: estimateFor(pages) };
}

function pendingOfTopic(topicId: number) {
  return Object.values(mockAdminLessons())
    .filter((l) => l.topicId === topicId && l.templateVersion !== VERSION)
    .filter((l) => l.materials.some((m) => m.type === "TEXT" && m.body?.trim()))
    .filter((l) => !getDb().drafts.some((d) => d.lessonId === l.id && d.status === "READY"))
    .filter((l) => !getDb().jobs.some((j) => j.lessonId === l.id && ACTIVE.includes(j.status)));
}

// ---------------- xuat ban ----------------

function publish(d: MockDraft): number {
  const lessons = mockAdminLessons();
  const info = mockTopicInfo(d.topicId)!;
  let l: LessonDetail | undefined = d.lessonId ? lessons[d.lessonId] : undefined;
  if (!l) {
    const siblings = Object.values(lessons).filter((x) => x.topicId === d.topicId);
    l = {
      id: mockAdminNextId(),
      topicId: d.topicId,
      topicName: info.node.name,
      title: d.title,
      summary: null,
      displayOrder: siblings.reduce((m, x) => Math.max(m, x.displayOrder), 0) + 1,
      isActive: true,
      materials: [],
    };
    lessons[l.id] = l;
  }
  const keep = l.materials.filter((m) => m.type !== "TEXT").sort((a, b) => a.displayOrder - b.displayOrder);
  let order = 1;
  const blocks: Material[] = d.sections
    .filter((s) => MATERIAL_KEY[s.key] && s.items.length)
    .map((s) => ({
      id: mockAdminNextId(),
      type: "TEXT",
      title: s.title,
      url: null,
      body: renderSectionMarkdown(s),
      displayOrder: order++,
      sectionKey: MATERIAL_KEY[s.key]!,
    }));
  keep.forEach((m) => Object.assign(m, { displayOrder: order++, sectionKey: "REFERENCES" }));
  Object.assign(l, {
    title: d.title,
    summary: d.sections.find((s) => s.key === "SUMMARY")?.items[0]?.content ?? null,
    templateVersion: VERSION,
    quickCheckQuestionIds: d.quick,
    materials: [...blocks, ...keep],
  });
  mockAdminSave();
  return l.id;
}

// ---------------- handlers ----------------

const A = "/api/v1/admin/ai";
const findDraft = (id: number) => getDb().drafts.find((d) => d.id === Number(id));
const openDraft = (id: number) => {
  const d = findDraft(id);
  if (!d) return { error: fail(404, 7012, "Không tìm thấy bản nháp bài học") };
  if (d.status !== "READY") return { error: fail(409, 7013, "Bản nháp đã được xuất bản hoặc đã bỏ") };
  return { d };
};
const regenerating = (d: MockDraft, key: string) =>
  getDb().jobs.some((j) => j.draftId === d.id && j.sectionKey === key && ACTIVE.includes(j.status));
const latexOk = (s: string) => {
  const dollars = (s.match(/(?<!\\)\$/g) ?? []).length;
  const open = (s.match(/(?<!\\)\{/g) ?? []).length;
  const close = (s.match(/(?<!\\)\}/g) ?? []).length;
  return dollars % 2 === 0 && open === close;
};

export const lessonAiHandlers = [
  http.get(`${A}/lesson-template`, ({ request }) => {
    const g = groupOf(new URL(request.url).searchParams.get("subjectCode") ?? undefined);
    return ok({
      version: VERSION,
      subjectGroup: g,
      subjectGroupLabel: {
        STEM: "Toán, Vật lí, Hóa học",
        SOCIAL: "Sinh học, Lịch sử, Địa lí",
        LANGUAGE: "Văn học – Ngôn ngữ, Tiếng Anh",
      }[g],
      blocks: BLOCKS.map((b) => ({
        key: b.key,
        title: b.title(g),
        required: b.required,
        minItems: b.min,
        maxItems: b.max,
        guide: "",
      })),
    });
  }),
  http.get(`${A}/lesson-coverage`, ({ request }) => {
    advanceAll();
    const subjectId = Number(new URL(request.url).searchParams.get("subjectId"));
    const subject = mockAdminSubjects().find((s) => s.id === subjectId);
    if (!subject) return fail(404, 2001, "Không tìm thấy môn học");
    const ofSubject = (topicId: number) => mockTopicInfo(topicId)?.subject.id === subjectId;
    const lessons = Object.values(mockAdminLessons()).filter((l) => l.isActive && ofSubject(l.topicId));
    return ok({
      subjectId,
      templateVersion: VERSION,
      totalLessons: lessons.length,
      normalizedLessons: lessons.filter((l) => l.templateVersion === VERSION).length,
      readyDrafts: getDb().drafts.filter((d) => d.status === "READY" && ofSubject(d.topicId)).length,
      activeJobs: getDb().jobs.filter(
        (j) => j.mode !== "SECTION" && ACTIVE.includes(j.status) && ofSubject(j.topicId!),
      ).length,
    });
  }),

  // ---- job ----
  http.post(`${A}/lesson-jobs/estimate`, async ({ request }) => {
    const plan = planLesson((await request.json()) as CreateLessonJobRequest);
    if (plan.error) return plan.error;
    return ok(estimateResponse(1, plan.pages, [], plan.cost));
  }),
  http.post(`${A}/lesson-jobs`, async ({ request }) => {
    if (mockAiDisabled()) return fail(503, 7009, "Tính năng AI chưa được bật (chưa cấu hình khóa API)");
    const b = (await request.json()) as CreateLessonJobRequest;
    const plan = planLesson(b);
    if (plan.error) return plan.error;
    advanceAll();
    if (getDb().jobs.some((j) => j.mode === "LESSON" && j.topicId === b.topicId && ACTIVE.includes(j.status)))
      return fail(409, 7015, "Chuyên đề này đang có một bài được AI soạn, hãy chờ xong");
    const { spent, pending } = budgetNumbers();
    if (spent + pending + plan.cost > BUDGET) return fail(422, 7006, "Đã vượt ngân sách AI của tháng này");
    const j = newJob({
      mode: "LESSON",
      topicId: b.topicId,
      documents: plan.ranges,
      note: b.note?.trim() || null,
      estimatedCostUsd: plan.cost,
    });
    getDb().jobs.push(j);
    save();
    return ok(j, "Đã xếp hàng yêu cầu soạn bài", 201);
  }),
  http.get(`${A}/lesson-jobs`, ({ request }) => {
    advanceAll();
    const sp = new URL(request.url).searchParams;
    const topicId = Number(sp.get("topicId")) || null;
    const active = sp.get("active") === "true";
    return ok(
      getDb()
        .jobs.filter((j) => (!topicId || j.topicId === topicId) && (!active || ACTIVE.includes(j.status)))
        .sort((a, b) => b.id - a.id),
    );
  }),
  http.get(`${A}/lesson-jobs/:id`, ({ params }) => {
    advanceAll();
    const j = getDb().jobs.find((x) => x.id === Number(params.id));
    return j ? ok(j) : fail(404, 7004, "Không tìm thấy yêu cầu soạn bài");
  }),
  // huy / chay lai: dung chung /jobs/{id}/... voi job sinh cau hoi -> chi xu ly id cua job soan bai
  http.post(`${A}/jobs/:id/cancel`, ({ params }) => {
    const j = getDb().jobs.find((x) => x.id === Number(params.id));
    if (!j) return undefined;
    if (!ACTIVE.includes(j.status))
      return fail(409, 7005, "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu");
    Object.assign(j, { status: "CANCELLED", finishedAt: now() });
    save();
    return ok(j);
  }),
  http.post(`${A}/jobs/:id/retry`, ({ params }) => {
    const j = getDb().jobs.find((x) => x.id === Number(params.id));
    if (!j) return undefined;
    if (j.status !== "FAILED" && j.status !== "CANCELLED")
      return fail(409, 7005, "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu");
    Object.assign(j, {
      status: "QUEUED",
      error: null,
      progressDone: 0,
      createdAt: now(),
      startedAt: null,
      finishedAt: null,
      note: j.note?.replace(/loi/gi, "") || null,
    });
    save();
    return ok(j);
  }),

  // ---- chuan hoa ----
  http.get(`${A}/lessons/:id/normalize/estimate`, ({ params }) => {
    const l = mockAdminLessons()[Number(params.id)];
    if (!l) return fail(404, 2006, "Không tìm thấy bài học");
    if (!l.materials.some((m) => m.type === "TEXT" && m.body?.trim()))
      return fail(
        400,
        7019,
        'Bài chưa có học liệu chữ (TEXT) nào để chuẩn hóa — hãy dùng "Soạn bằng AI" từ tài liệu',
      );
    return ok(estimateResponse(1, 0, [l.id], normalizeCost(l)));
  }),
  http.post(`${A}/lessons/:id/normalize`, async ({ params, request }) => {
    const l = mockAdminLessons()[Number(params.id)];
    if (!l) return fail(404, 2006, "Không tìm thấy bài học");
    if (!l.materials.some((m) => m.type === "TEXT" && m.body?.trim()))
      return fail(400, 7019, "Bài chưa có học liệu chữ (TEXT) nào để chuẩn hóa");
    advanceAll();
    if (getDb().drafts.some((d) => d.lessonId === l.id && d.status === "READY"))
      return fail(409, 7015, "Bài này đã có bản nháp chuẩn hóa chờ duyệt");
    if (getDb().jobs.some((j) => j.lessonId === l.id && ACTIVE.includes(j.status)))
      return fail(409, 7015, "Bài này đang được AI chuẩn hóa");
    const b = ((await request.json().catch(() => ({}))) ?? {}) as { note?: string | null };
    const j = newJob({
      mode: "NORMALIZE",
      topicId: l.topicId,
      lessonId: l.id,
      note: b.note?.trim() || null,
      estimatedCostUsd: normalizeCost(l),
    });
    getDb().jobs.push(j);
    save();
    return ok(j, "Đã xếp hàng chuẩn hóa bài học", 201);
  }),
  http.get(`${A}/topics/:id/normalize/estimate`, ({ params }) => {
    advanceAll();
    const list = pendingOfTopic(Number(params.id));
    return ok(
      estimateResponse(
        list.length,
        0,
        list.map((l) => l.id),
        Math.round(list.reduce((n, l) => n + normalizeCost(l), 0) * 10_000) / 10_000,
      ),
    );
  }),
  http.post(`${A}/topics/:id/normalize`, ({ params }) => {
    advanceAll();
    const topicId = Number(params.id);
    const list = pendingOfTopic(topicId);
    if (!list.length) return fail(400, 7019, "Chuyên đề không còn bài nào cần chuẩn hóa");
    const jobs = list.map((l, i) =>
      newJob({
        mode: "NORMALIZE",
        topicId,
        lessonId: l.id,
        estimatedCostUsd: normalizeCost(l),
        createdAt: new Date(Date.now() + i * 2500).toISOString(), // chay lan luot
      }),
    );
    getDb().jobs.push(...jobs);
    save();
    return ok(jobs, "Đã xếp hàng chuẩn hóa các bài của chuyên đề", 201);
  }),

  // ---- ban nhap ----
  http.get(`${A}/lesson-drafts`, ({ request }) => {
    advanceAll();
    const sp = new URL(request.url).searchParams;
    const topicId = Number(sp.get("topicId")) || null;
    const status = sp.get("status");
    const items = getDb()
      .drafts.filter((d) => (!topicId || d.topicId === topicId) && (!status || d.status === status))
      .sort((a, b) => b.id - a.id)
      .map(toSummary);
    return ok({ items, page: 1, size: items.length, totalElements: items.length, totalPages: 1 });
  }),
  http.get(`${A}/lesson-drafts/:id`, ({ params }) => {
    advanceAll();
    const d = findDraft(Number(params.id));
    return d ? ok(toDraft(d)) : fail(404, 7012, "Không tìm thấy bản nháp bài học");
  }),
  http.get(`${A}/lesson-drafts/:id/sources`, ({ params }) => {
    const d = findDraft(Number(params.id));
    return d ? ok({ sources: sourcesOf(d) }) : fail(404, 7012, "Không tìm thấy bản nháp bài học");
  }),
  http.put(`${A}/lesson-drafts/:id/title`, async ({ params, request }) => {
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const b = (await request.json()) as { title: string };
    if (!b.title?.trim()) return fail(400, 1001, "Tên bài không được để trống");
    r.d.title = b.title.trim();
    r.d.updatedAt = now();
    save();
    return ok(toDraft(r.d));
  }),
  http.put(`${A}/lesson-drafts/:id/sections/:key`, async ({ params, request }) => {
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const key = String(params.key) as BlockKey;
    const s = r.d.sections.find((x) => x.key === key);
    if (!s || key === "QUICK_CHECK") return fail(400, 7016, `Khối không sửa được: ${key}`);
    if (regenerating(r.d, key)) return fail(409, 7015, "Khối này đang được AI soạn lại, hãy chờ xong");
    const { items } = (await request.json()) as { items: SectionItemInput[] };
    const block = BLOCKS.find((b) => b.key === key)!;
    const errors: string[] = [];
    if (block.required && !items.length) errors.push("Khối bắt buộc phải có ít nhất 1 ý");
    if (items.length > block.max) errors.push(`Khối này tối đa ${block.max} ý`);
    items.forEach((i, k) => {
      if (!i.content?.trim()) errors.push(`${key} ý ${k + 1}: nội dung rỗng`);
      else if (![i.heading, i.content, i.solution, i.answer].every((x) => latexOk(x ?? "")))
        errors.push(`${key} ý ${k + 1}: công thức LaTeX không cân dấu $ hoặc ngoặc {}`);
      if (key === "EXAMPLES" && !i.solution?.trim()) errors.push(`${key} ý ${k + 1}: ví dụ thiếu lời giải`);
    });
    if (key === "SUMMARY" && (items[0]?.content.trim().length ?? 0) > 300)
      errors.push("Tóm tắt tối đa 300 ký tự");
    if (errors.length) return fail(400, 7016, errors.join("; "));
    const ex = key === "EXAMPLES";
    s.items = items.map((i) => ({
      heading: i.heading?.trim() ?? "",
      content: i.content.trim().replace(/^#{1,6}\s+(.+)$/gm, "**$1**"),
      level: ex ? ((i.level as DraftItem["level"]) ?? "") : "",
      solution: ex ? (i.solution ?? "").trim() : "",
      answer: ex ? (i.answer ?? "").trim() : "",
      sourceDoc: i.sourceDoc ?? 0,
      sourcePage: i.sourcePage ?? 0,
      sourceQuote: i.sourceQuote ?? "",
      warnings: [],
    }));
    s.warnings =
      s.items.length && (s.items.length < block.min || s.items.length > block.max)
        ? [
            {
              severity: "YELLOW",
              code: "STRUCTURE",
              message: `Khung quy định ${block.min}–${block.max} ý, bản nháp có ${s.items.length} ý`,
            },
          ]
        : [];
    r.d.review[key] = "EDITED";
    r.d.reviewedBy = ADMIN_ID;
    r.d.updatedAt = now();
    save();
    return ok(toDraft(r.d), "Đã lưu khối");
  }),
  http.post(`${A}/lesson-drafts/:id/sections/:key/review`, async ({ params, request }) => {
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const key = String(params.key) as BlockKey;
    const s = r.d.sections.find((x) => x.key === key);
    if (!s) return fail(400, 7016, `Khối không tồn tại: ${key}`);
    const b = (await request.json()) as { state: "KEPT" | "PENDING"; acknowledgeWarnings?: boolean };
    if (b.state === "PENDING") delete r.d.review[key];
    else {
      if (regenerating(r.d, key)) return fail(409, 7015, "Khối này đang được AI soạn lại, hãy chờ xong");
      const red = [...s.warnings, ...s.items.flatMap((i) => i.warnings)].some((w) => w.severity === "RED");
      if (red && !b.acknowledgeWarnings)
        return fail(422, 7017, "Khối này còn cảnh báo đỏ, hãy xem và xác nhận trước khi giữ");
      if (key !== "QUICK_CHECK" && s.required && !s.items.length)
        return fail(400, 7016, "Khối bắt buộc đang trống, hãy sửa hoặc soạn lại");
      r.d.review[key] = r.d.review[key] === "EDITED" ? "EDITED" : "KEPT";
    }
    r.d.reviewedBy = ADMIN_ID;
    r.d.updatedAt = now();
    save();
    return ok(toDraft(r.d));
  }),
  http.post(`${A}/lesson-drafts/:id/sections/:key/regenerate`, async ({ params, request }) => {
    if (mockAiDisabled()) return fail(503, 7009, "Tính năng AI chưa được bật (chưa cấu hình khóa API)");
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const key = String(params.key) as BlockKey;
    if (!r.d.sections.some((x) => x.key === key) || key === "QUICK_CHECK")
      return fail(400, 7016, `Khối không sửa được: ${key}`);
    if (regenerating(r.d, key)) return fail(409, 7015, "Khối này đang được AI soạn lại, hãy chờ xong");
    const b = ((await request.json().catch(() => ({}))) ?? {}) as { note?: string | null };
    const j = newJob({
      mode: "SECTION",
      topicId: r.d.topicId,
      lessonId: r.d.lessonId,
      draftId: r.d.id,
      sectionKey: key,
      note: b.note?.trim() || null,
      estimatedCostUsd: 0.04,
    });
    getDb().jobs.push(j);
    save();
    return ok(j, "Đã xếp hàng soạn lại khối", 201);
  }),
  http.get(`${A}/lesson-drafts/:id/quick-check/candidates`, ({ params }) => {
    const d = findDraft(Number(params.id));
    return d ? ok(mockApprovedQuestions(d.topicId)) : fail(404, 7012, "Không tìm thấy bản nháp bài học");
  }),
  http.put(`${A}/lesson-drafts/:id/quick-check`, async ({ params, request }) => {
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const { questionIds } = (await request.json()) as { questionIds: number[] };
    if (!questionIds?.length || questionIds.length > 5) return fail(400, 1001, "Chọn từ 1 đến 5 câu");
    const bank = new Set(mockApprovedQuestions(r.d.topicId).map((q) => q.questionId));
    const bad = questionIds.find((id) => !bank.has(id));
    if (bad) return fail(400, 7018, `Câu #${bad} chưa duyệt hoặc không thuộc chuyên đề của bài`);
    r.d.quick = [...new Set(questionIds)];
    r.d.review.QUICK_CHECK = "EDITED";
    const qc = r.d.sections.find((s) => s.key === "QUICK_CHECK")!;
    qc.warnings =
      r.d.quick.length < 3
        ? [{ severity: "YELLOW", code: "QUICK_CHECK_SHORT", message: "Nên có 3–5 câu tự kiểm tra" }]
        : [];
    r.d.updatedAt = now();
    save();
    return ok(toDraft(r.d));
  }),
  http.post(`${A}/lesson-drafts/:id/publish`, ({ params }) => {
    advanceAll();
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    const b = blockers(r.d);
    if (b.length) return fail(422, 7014, b.join("; "));
    if (r.d.lessonId && !mockAdminLessons()[r.d.lessonId])
      return fail(404, 2006, "Bài cũ đã bị xóa, không thể xuất bản bản chuẩn hóa");
    const lessonId = publish(r.d);
    Object.assign(r.d, {
      status: "PUBLISHED",
      publishedLessonId: lessonId,
      publishedAt: now(),
      updatedAt: now(),
    });
    save();
    return ok(toDraft(r.d), "Đã xuất bản bài học");
  }),
  http.post(`${A}/lesson-drafts/:id/discard`, ({ params }) => {
    const r = openDraft(Number(params.id));
    if (r.error) return r.error;
    Object.assign(r.d, { status: "DISCARDED", updatedAt: now() });
    save();
    return ok(toDraft(r.d), "Đã bỏ bản nháp");
  }),
  http.post(`${A}/lesson-drafts/:id/restore`, ({ params }) => {
    const d = findDraft(Number(params.id));
    if (!d) return fail(404, 7012, "Không tìm thấy bản nháp bài học");
    if (d.status !== "PUBLISHED" || !d.previous)
      return fail(409, 7013, "Chỉ khôi phục được bài đã chuẩn hóa và xuất bản");
    const l = mockAdminLessons()[d.previous.id];
    if (l) {
      const others = l.materials.filter((m) => m.type !== "TEXT");
      Object.assign(l, {
        title: d.previous.title,
        summary: d.previous.summary,
        templateVersion: d.previous.templateVersion,
        quickCheckQuestionIds: d.previous.quickCheckQuestionIds,
        materials: [
          ...d.previous.materials.filter((m) => m.type === "TEXT"),
          ...others.map((m) => {
            const was = d.previous!.materials.find((x) => x.type === m.type && x.url === m.url);
            return {
              ...m,
              displayOrder: was?.displayOrder ?? m.displayOrder,
              sectionKey: was?.sectionKey ?? null,
            };
          }),
        ],
      });
      mockAdminSave();
    }
    Object.assign(d, { status: "REVERTED", updatedAt: now() });
    save();
    return ok(toDraft(d), "Đã khôi phục bài cũ");
  }),
  // tep goc: PDF toi gian de trinh xem trinh duyet mo duoc
  http.get(`${A}/documents/:id/file`, () => {
    const pdf =
      "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 60>>stream\nBT /F1 18 Tf 60 760 Td (Tai lieu mau - ban goc PDF) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF";
    return new HttpResponse(pdf, { headers: { "Content-Type": "application/pdf" } });
  }),
  // tai anh (Cloudinary) cho o "[Can hinh]"
  http.post("/api/v1/files/upload", () =>
    ok(
      {
        publicId: `mock/${Date.now()}`,
        secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/samples/math-graph.png",
        format: "png",
      },
      "Tải tệp tin lên Cloudinary thành công",
    ),
  ),
];
