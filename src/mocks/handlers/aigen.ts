import { http, HttpResponse } from "msw";
import type {
  CreateJobRequest,
  GenerationItem,
  GeneratedQuestionView,
  ItemStatus,
  JobDetail,
  JobStatus,
  JobSummary,
  SourceDocument,
  UpdateItemRequest,
} from "@/features/aigen/types";
import type { CreateQuestionRequest, Difficulty, OptionLabel } from "@/features/questionbank/types";
import { ADMIN_ID } from "../fixtures/admin";
import { mockCreateAiDraft, mockTopicSubject } from "./admin";

/**
 * Du lieu gia module AI sinh cau hoi (/api/v1/admin/ai/*), hinh dang khop backend aigen.
 * Kich ban thu nhanh:
 * - Yeu cau moi tu chay: Dang cho (2s) -> Dang sinh (6s) -> Dang kiem tra (4s) -> luu dan tung cau -> Hoan tat.
 * - So cau >= 25 -> Loi "AI tra loi bi cat..." (thu nut Chay lai).
 * - Moi 10 cau: 7 dat (vai cau co canh bao), 1 nghi sai dap an, 1 khong khop nguon, 1 trung.
 * - Tai lieu ten co chu "scan" / anh -> khong co lop chu (khong doi chieu nguon, chi canh bao).
 * - Tai tep ten co chu "matkhau" -> 7002; tren 100 trang -> 7003.
 * - Tat tinh nang AI: localStorage.setItem("mock:ai-disabled", "1") -> 7009.
 * - Xoa du lieu gia: localStorage.removeItem("mock:aigen-db").
 */
const ok = <T>(data: T, message = "Thao tác thành công", status = 200) =>
  HttpResponse.json({ code: status, message, data }, { status });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });

const KEY = "mock:aigen-db";
const BUDGET = 30;
const MAX_PAGES_PER_JOB = 40;
const MODEL = "claude-sonnet-5-5";

interface MockJob {
  summary: JobSummary;
  pageFrom: number | null;
  pageTo: number | null;
  note: string | null;
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number };
  cancelRequested: boolean;
  /** Ket qua da sinh (hien dan khi luu). */
  pendingItems: GenerationItem[] | null;
  items: GenerationItem[];
}

/** Job sinh lai mot cau (ITEM). */
interface MockItemJob {
  jobId: number;
  parentId: number;
  itemId: number;
  note: string | null;
  status: JobStatus;
  error: string | null;
  createdAt: string;
}

interface AigenDb {
  seq: number;
  documents: SourceDocument[];
  jobs: MockJob[];
  itemJobs?: MockItemJob[];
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

const NOW = Date.now();
const H = 3_600_000;
const D = 24 * H;
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const now = () => new Date().toISOString();

// ---------------- ngan hang cau mau ----------------

interface Template {
  type: "MCQ_4" | "FILL_IN";
  difficulty: Difficulty;
  stem: string;
  options?: string[];
  correct?: OptionLabel;
  answer?: string;
  solution: string;
  distractors?: string[];
  page: number;
  quote: string;
}

const BANK: Template[] = [
  {
    type: "MCQ_4",
    difficulty: "APPLICATION",
    stem: "Cho hàm số $y = x^3 - 3mx^2 + 3(m^2 - 1)x - m^3$. Có bao nhiêu giá trị nguyên của tham số $m \\in [-10; 10]$ để hàm số đạt cực đại tại $x = 1$?",
    options: ["2 giá trị", "1 giá trị", "0 giá trị", "3 giá trị"],
    correct: "B",
    solution:
      "$y' = 3x^2 - 6mx + 3(m^2-1)$, $y'(1) = 0 \\Leftrightarrow m^2 - 2m = 0 \\Leftrightarrow m \\in \\{0; 2\\}$. Thử lại $y''(1) = 6 - 6m < 0$ chỉ đúng với $m = 2$.",
    distractors: ["A: quên thử lại dấu $y''$", "C: nhầm điều kiện cực tiểu", "D: tính cả nghiệm ngoại lai"],
    page: 12,
    quote: "Điều kiện cần và đủ để hàm số bậc ba đạt cực đại tại $x_0$ là $y'(x_0) = 0$ và $y''(x_0) < 0$.",
  },
  {
    type: "MCQ_4",
    difficulty: "COMPREHENSION",
    stem: "Tìm tất cả các giá trị thực của tham số $m$ để hàm số $y = x^4 - 2mx^2 + 1$ có ba điểm cực trị.",
    options: ["$m > 0$", "$m < 0$", "$m \\ge 0$", "$m \\ne 0$"],
    correct: "A",
    solution: "$y' = 4x(x^2 - m)$ có ba nghiệm phân biệt khi và chỉ khi $m > 0$.",
    distractors: ["B: nhầm dấu", "C: lấy cả $m = 0$", "D: chỉ xét $m$ khác 0"],
    page: 13,
    quote: "Hàm trùng phương $y = ax^4 + bx^2 + c$ có ba điểm cực trị khi và chỉ khi $ab < 0$.",
  },
  {
    type: "FILL_IN",
    difficulty: "APPLICATION",
    stem: "Một người gửi 100 triệu đồng vào ngân hàng với lãi suất $6\\%$/năm, lãi kép. Sau ít nhất bao nhiêu năm số tiền cả gốc lẫn lãi vượt 150 triệu đồng?",
    answer: "7",
    solution: "$100(1{,}06)^n > 150 \\Leftrightarrow n > \\log_{1{,}06} 1{,}5 \\approx 6{,}96$, vậy $n = 7$.",
    page: 14,
    quote:
      "Công thức lãi kép: $T_n = A(1 + r)^n$, trong đó $A$ là số tiền gửi ban đầu, $r$ là lãi suất mỗi kì.",
  },
  {
    type: "MCQ_4",
    difficulty: "RECOGNITION",
    stem: "Đồ thị hàm số $y = \\dfrac{2x - 1}{x + 1}$ có tiệm cận ngang là đường thẳng nào?",
    options: ["$y = -1$", "$y = 2$", "$x = -1$", "$y = \\tfrac{1}{2}$"],
    correct: "B",
    solution: "$\\lim_{x \\to \\pm\\infty} y = 2$ nên tiệm cận ngang là $y = 2$.",
    page: 15,
    quote: "Đồ thị hàm số $y = \\dfrac{ax+b}{cx+d}$ có tiệm cận ngang $y = \\dfrac{a}{c}$.",
  },
  {
    type: "FILL_IN",
    difficulty: "COMPREHENSION",
    stem: "Giá trị lớn nhất của hàm số $f(x) = -x^2 + 4x - 1$ trên đoạn $[0; 3]$ bằng bao nhiêu?",
    answer: "3",
    solution: "Đỉnh $x = 2 \\in [0;3]$, $f(2) = 3$; $f(0) = -1$, $f(3) = 2$. Vậy giá trị lớn nhất là $3$.",
    page: 16,
    quote:
      "Để tìm giá trị lớn nhất của hàm số liên tục trên đoạn, so sánh giá trị tại các điểm tới hạn và hai đầu mút.",
  },
  {
    type: "MCQ_4",
    difficulty: "APPLICATION",
    stem: "Số giao điểm của đồ thị hàm số $y = x^3 - 3x + 1$ với trục hoành là",
    options: ["1", "2", "3", "0"],
    correct: "C",
    solution: "$y_{CĐ} = y(-1) = 3 > 0$, $y_{CT} = y(1) = -1 < 0$ nên đồ thị cắt trục hoành tại 3 điểm.",
    page: 18,
    quote: "Đồ thị hàm bậc ba cắt trục hoành tại ba điểm phân biệt khi $y_{CĐ} \\cdot y_{CT} < 0$.",
  },
  {
    type: "MCQ_4",
    difficulty: "HIGH_APPLICATION",
    stem: "Có bao nhiêu giá trị nguyên của $m$ để phương trình $x^3 - 3x = m$ có ba nghiệm thực phân biệt?",
    options: ["3", "4", "5", "2"],
    correct: "A",
    solution: "Cần $-2 < m < 2$, có 3 giá trị nguyên $m \\in \\{-1; 0; 1\\}$.",
    page: 19,
    quote:
      "Số nghiệm của phương trình $f(x) = m$ bằng số giao điểm của đồ thị $y = f(x)$ với đường thẳng $y = m$.",
  },
  {
    type: "MCQ_4",
    difficulty: "COMPREHENSION",
    stem: "Tính $\\log_{10} 1000$.",
    options: ["1", "2", "3", "4"],
    correct: "D",
    solution: "$\\log_{10} 1000 = 3$.",
    page: 12,
    quote: "Logarit thập phân: $\\log x = \\log_{10} x$.",
  },
  {
    type: "MCQ_4",
    difficulty: "COMPREHENSION",
    stem: "Cho hàm số $y = \\dfrac{2x-1}{x+1}$. Khẳng định nào sau đây đúng về tiệm cận của đồ thị hàm số?",
    options: [
      "Tiệm cận đứng $x = 1$",
      "Tiệm cận đứng $x = -1$, tiệm cận ngang $y = 2$",
      "Không có tiệm cận ngang",
      "Tiệm cận ngang $y = -1$",
    ],
    correct: "B",
    solution: "Mẫu bằng 0 tại $x = -1$; $\\lim y = 2$.",
    page: 12,
    quote: "Các đường tiệm cận được dùng để phác họa nhanh hình dạng đồ thị hàm phân thức.",
  },
  {
    type: "MCQ_4",
    difficulty: "RECOGNITION",
    stem: "Hàm số $y = x^3 - 3x$ đồng biến trên khoảng nào?",
    options: ["$(-1; 1)$", "$(1; +\\infty)$", "$(-\\infty; 1)$", "$(0; 2)$"],
    correct: "B",
    solution: "$y' = 3x^2 - 3 > 0 \\Leftrightarrow |x| > 1$.",
    page: 11,
    quote: "Hàm số đồng biến trên khoảng mà đạo hàm dương (trừ hữu hạn điểm).",
  },
];

/** Vi tri trong moi chu ki 10 cau: 7 = nghi sai dap an, 8 = khong khop nguon, 9 = trung. */
const CYCLE: Record<number, ItemStatus> = { 7: "REJECTED_VERIFY", 8: "REJECTED_SOURCE", 9: "DUPLICATE" };
const STATUS_AT = (i: number): ItemStatus => CYCLE[i % 10] ?? "ACCEPTED";

function generateItems(job: MockJob, doc: SourceDocument | undefined): GenerationItem[] {
  const s = job.summary;
  const textLayer = !!doc?.hasTextLayer;
  const offset = job.pageFrom ? job.pageFrom - 1 : 0;
  const items: GenerationItem[] = [];
  for (let i = 0; i < s.requestedCount; i++) {
    const t = BANK[(i + s.id) % BANK.length]!;
    const type = s.questionType ?? t.type;
    const tpl = type === t.type ? t : BANK.find((b) => b.type === type)!;
    const difficulty = s.difficulty ?? tpl.difficulty;
    let status = STATUS_AT(i);
    if (status === "REJECTED_SOURCE" && !textLayer) status = "ACCEPTED";
    const warnings: string[] = [];
    if (!textLayer) warnings.push("Chưa đối chiếu nguồn (tài liệu là ảnh hoặc bản scan)");
    if (status === "ACCEPTED" && i % 10 === 2) {
      const far: Record<Difficulty, Difficulty> = {
        RECOGNITION: "APPLICATION",
        COMPREHENSION: "HIGH_APPLICATION",
        APPLICATION: "RECOGNITION",
        HIGH_APPLICATION: "COMPREHENSION",
      };
      warnings.push(
        `Mức độ có thể chưa đúng: kiểm tra lại cho là ${far[difficulty]}, AI soạn gắn ${difficulty}`,
      );
    }
    if (status === "ACCEPTED" && i % 10 === 5 && tpl.type === "FILL_IN")
      warnings.push(`Giải lại ra 6 (không chắc chắn), khác đáp án ${tpl.answer}`);
    const key = tpl.type === "MCQ_4" ? tpl.correct! : tpl.answer!;
    const wrong = tpl.type === "MCQ_4" ? ("ABCD".replace(key, "")[0] as string) : "6";
    const page = Math.min(tpl.page, doc?.pageCount ?? tpl.page);
    const view: GeneratedQuestionView = {
      questionType: tpl.type,
      difficulty,
      grade: s.grade,
      topicId: s.topicIds[i % s.topicIds.length] ?? null,
      stem: tpl.stem,
      options: tpl.type === "MCQ_4" ? tpl.options! : [],
      correctOption: tpl.type === "MCQ_4" ? tpl.correct! : "",
      answerValue: tpl.type === "FILL_IN" ? tpl.answer! : "",
      solution: tpl.solution,
      distractorNotes: tpl.distractors ?? [],
    };
    items.push({
      id: 0,
      itemNo: i + 1,
      status,
      rejectReason:
        status === "REJECTED_VERIFY"
          ? `Giải lại độc lập ra ${wrong}, AI soạn ghi ${key} (nghi sai đáp án)`
          : status === "REJECTED_SOURCE"
            ? `Đoạn trích nguồn không khớp nội dung trang ${page + offset} (độ khớp 62%)`
            : status === "DUPLICATE"
              ? "Gần trùng với một câu đã có trong ngân hàng"
              : null,
      warnings,
      question: view,
      sourcePage: page + offset,
      // cau "khong khop nguon": doan trich bi dien giai lai, khong co nguyen van tren trang
      sourceQuote: status === "REJECTED_SOURCE" ? `Theo tài liệu, ${tpl.quote.toLowerCase()}` : tpl.quote,
      verifyAnswer: status === "REJECTED_VERIFY" ? wrong : status === "ACCEPTED" ? key : null,
      questionId: null,
      reviewState: "PENDING",
      originalQuestion: null,
    });
  }
  return items;
}

function toCreateRequest(v: GeneratedQuestionView): CreateQuestionRequest {
  const mcq = v.questionType === "MCQ_4";
  return {
    questionType: mcq ? "MCQ_4" : "FILL_IN",
    primaryTopicId: v.topicId ?? 0,
    secondaryTopicIds: [],
    grade: v.grade ?? 12,
    difficulty: v.difficulty as Difficulty,
    passageId: null,
    clusterOrder: null,
    stem: v.stem,
    options: mcq ? v.options : null,
    correctOption: mcq ? (v.correctOption as OptionLabel) : null,
    answerValue: mcq ? null : v.answerValue,
    solution: v.solution,
  };
}

// ---------------- chi phi (giong CostCalculator backend) ----------------

const cost = (input: number, output: number, inPrice: number, outPrice: number) =>
  (input * inPrice + output * outPrice) / 1_000_000;

function estimate(pages: number, count: number) {
  const gen = cost(pages * 3800 + 4000, count * 1200, 2, 10);
  const verify = cost(count * 800, count * 3000, 4, 20);
  const classify = cost(count * 800 + 1000, count * 300, 0.1, 0.5);
  return Math.round((gen + verify + classify) * 10_000) / 10_000;
}

// ---------------- seed ----------------

function doc(
  id: number,
  title: string,
  subjectId: number | null,
  fileName: string,
  pageCount: number,
  hasTextLayer: boolean,
  sizeBytes: number,
  uploadedBy: number,
  createdAt: string,
): SourceDocument {
  const lower = fileName.toLowerCase();
  return {
    id,
    title,
    subjectId,
    fileName,
    mimeType: lower.endsWith(".png")
      ? "image/png"
      : lower.endsWith(".jpg")
        ? "image/jpeg"
        : "application/pdf",
    sizeBytes,
    pageCount,
    hasTextLayer,
    uploadedBy,
    createdAt,
  };
}

function seed(): AigenDb {
  const documents = [
    doc(
      1,
      "Đề cương Ôn tập Toán 12 — Chương 1",
      1,
      "De_cuong_Toan12_C1.pdf",
      24,
      true,
      3_565_000,
      ADMIN_ID,
      ago(2 * H),
    ),
    doc(2, "Chuyên đề Logarit — bản scan", 1, "Scan_Logarit_12.pdf", 18, false, 8_120_000, 7, ago(5 * H)),
    doc(
      3,
      "Đề thi thử HSA 2026 — Toán, đề số 3",
      1,
      "De_thi_thu_HSA_Toan_03.pdf",
      12,
      true,
      1_240_000,
      ADMIN_ID,
      ago(D),
    ),
    doc(4, "Tài liệu Vật lí — Dao động cơ", 3, "Dao_dong_co.pdf", 30, true, 4_410_000, 3, ago(2 * D)),
    doc(5, "Ảnh chụp bài tập Xác suất", 1, "Bai_tap_xac_suat.png", 1, false, 940_000, ADMIN_ID, ago(3 * D)),
    doc(6, "Tổng hợp lý thuyết Hóa vô cơ", 4, "Hoa_vo_co_tong_hop.pdf", 64, true, 9_870_000, 7, ago(5 * D)),
  ];
  const job = (
    id: number,
    d: SourceDocument,
    patch: Partial<JobSummary>,
    extra: Partial<MockJob> = {},
  ): MockJob => ({
    summary: {
      id,
      documentId: d.id,
      documentTitle: d.title,
      mode: "FROM_DOCUMENT",
      status: "DONE",
      subjectId: d.subjectId ?? 1,
      topicIds: [37],
      questionType: null,
      difficulty: null,
      grade: 12,
      requestedCount: 10,
      acceptedCount: 0,
      savedCount: 0,
      rejectedCount: 0,
      progressDone: 0,
      progressTotal: 0,
      model: MODEL,
      estimatedCostUsd: 0.85,
      costUsd: 0,
      error: null,
      requestedBy: ADMIN_ID,
      createdAt: ago(D),
      startedAt: ago(D - 5_000),
      finishedAt: ago(D - 140_000),
      ...patch,
    },
    pageFrom: null,
    pageTo: null,
    note: null,
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    cancelRequested: false,
    pendingItems: null,
    items: [],
    ...extra,
  });
  const jobs: MockJob[] = [
    job(
      1,
      documents[0]!,
      {
        topicIds: [37, 38],
        createdAt: ago(3 * H),
        startedAt: ago(3 * H - 4_000),
        finishedAt: ago(3 * H - 139_000),
        costUsd: 0.71,
      },
      {
        pageFrom: 5,
        pageTo: 16,
        note: "Tập trung vào các bài toán chứa tham số m ở mức độ Vận dụng, tránh câu hỏi nhận biết thuần túy.",
        tokens: { input: 1_200_000, output: 45_000, cacheRead: 800_000, cacheWrite: 300_000 },
      },
    ),
    job(
      2,
      documents[2]!,
      {
        mode: "SPLIT_EXAM",
        topicIds: [34, 37, 41],
        requestedCount: 8,
        createdAt: ago(D),
        costUsd: 0.42,
        estimatedCostUsd: 0.6,
      },
      { tokens: { input: 210_000, output: 30_000, cacheRead: 120_000, cacheWrite: 60_000 } },
    ),
    job(3, documents[5]!, {
      status: "FAILED",
      topicIds: [81],
      requestedCount: 30,
      questionType: "MCQ_4",
      difficulty: "APPLICATION",
      error: "AI trả lời bị cắt do vượt giới hạn độ dài, hãy giảm số câu hoặc khoảng trang",
      costUsd: 0.38,
      estimatedCostUsd: 1.9,
      requestedBy: 7,
      createdAt: ago(2 * D),
      startedAt: ago(2 * D - 3_000),
      finishedAt: ago(2 * D - 95_000),
    }),
    job(4, documents[3]!, {
      status: "CANCELLED",
      topicIds: [71],
      questionType: "MCQ_4",
      difficulty: "RECOGNITION",
      costUsd: 0,
      estimatedCostUsd: 0.8,
      requestedBy: 3,
      createdAt: ago(4 * D),
      startedAt: null,
      finishedAt: ago(4 * D - 20_000),
    }),
  ];
  const db: AigenDb = { seq: 100, documents, jobs };
  // ket qua san cho cac yeu cau da xong
  for (const j of jobs.filter((x) => x.summary.status === "DONE")) {
    j.items = finalize(
      db,
      j,
      generateItems(
        j,
        documents.find((d) => d.id === j.summary.documentId),
      ),
    );
  }
  // yeu cau #1 da duyet xong va luu cac cau dat vao ngan hang; cac yeu cau khac dang cho duyet
  const first = jobs[0];
  if (first?.summary.status === "DONE") {
    for (const it of first.items) {
      if (it.status !== "ACCEPTED" || !it.question) continue;
      const r = mockCreateAiDraft(toCreateRequest(it.question), first.summary.requestedBy);
      if (typeof r !== "number") continue;
      it.reviewState = "KEPT";
      it.questionId = r;
      first.summary.savedCount++;
    }
  }
  db.itemJobs = [];
  return db;
}

/** Danh id cho item, cap nhat so dem. Cau chua vao ngan hang: admin duyet roi moi luu. */
function finalize(db: AigenDb, job: MockJob, items: GenerationItem[]): GenerationItem[] {
  const out = items.map((it) => ({ ...it, id: ++db.seq }));
  const accepted = out.filter((i) => i.status === "ACCEPTED").length;
  job.summary.acceptedCount = accepted;
  job.summary.rejectedCount = out.length - accepted;
  job.summary.progressTotal = out.length;
  job.summary.progressDone = out.length;
  return out;
}

/** Luu cac cau da Giu / Sua chua luu vao ngan hang (giong GenerationReviewService.save). */
function saveApproved(job: MockJob, actor: number) {
  let saved = 0;
  const failures: { itemId: number; itemNo: number; message: string }[] = [];
  for (const it of job.items) {
    if (it.questionId != null || !(it.reviewState === "KEPT" || it.reviewState === "EDITED") || !it.question)
      continue;
    if (getDb().itemJobs?.some((x) => x.itemId === it.id && ["QUEUED", "RUNNING"].includes(x.status)))
      continue;
    const r = mockCreateAiDraft(toCreateRequest(it.question), actor);
    if (typeof r !== "number") {
      failures.push({ itemId: it.id, itemNo: it.itemNo, message: "Ngân hàng câu hỏi từ chối câu này" });
      continue;
    }
    it.questionId = r;
    if (it.status !== "ACCEPTED")
      it.warnings = [...it.warnings, "Admin giữ dù bị loại ở bước kiểm tra tự động"];
    saved++;
  }
  job.summary.savedCount = (job.summary.savedCount ?? 0) + saved;
  return { saved, failures };
}

/** Du lieu luu tu ban truoc (cau tu vao ngan hang) -> them truong duyet. */
function migrate(d: AigenDb): AigenDb {
  for (const j of d.jobs) {
    j.summary.savedCount ??= j.items.filter((i) => i.questionId != null).length;
    for (const i of j.items) {
      i.reviewState ??= i.questionId != null ? "KEPT" : "PENDING";
      i.originalQuestion ??= null;
    }
  }
  d.itemJobs ??= [];
  return d;
}

let db: AigenDb | null = null;
const getDb = (): AigenDb => (db ??= migrate(read<AigenDb>(KEY) ?? seed()));
const save = () => write(KEY, db);

// ---------------- mo phong worker ----------------

const QUEUE_MS = 2_000;
const GEN_MS = 6_000;
const CHECK_MS = 4_000;
const SAVE_MS = 500;

/** Day trang thai job theo thoi gian da troi qua (goi moi khi doc). */
function advance(job: MockJob) {
  const s = job.summary;
  if (!["QUEUED", "RUNNING", "VALIDATING"].includes(s.status)) return;
  const t0 = new Date(s.createdAt).getTime();
  const el = Date.now() - t0;
  const finish = (status: JobStatus, error: string | null = null) => {
    s.status = status;
    s.error = error;
    s.finishedAt = now();
  };
  if (job.cancelRequested && s.status !== "QUEUED") return finish("CANCELLED");
  if (s.status === "QUEUED" && el >= QUEUE_MS) {
    s.status = "RUNNING";
    s.startedAt = new Date(t0 + QUEUE_MS).toISOString();
  }
  if (s.status === "RUNNING" && el >= QUEUE_MS + GEN_MS) {
    const d = getDb().documents.find((x) => x.id === s.documentId);
    const pages = job.pageFrom ? job.pageTo! - job.pageFrom + 1 : (d?.pageCount ?? 1);
    job.tokens = {
      input: pages * 3600 + 4000,
      output: s.requestedCount * 1100,
      cacheRead: pages * 2000,
      cacheWrite: pages * 1800,
    };
    s.costUsd = Math.round(usd(s.estimatedCostUsd) * 0.8 * 10_000) / 10_000;
    if (s.requestedCount >= 25)
      return finish("FAILED", "AI trả lời bị cắt do vượt giới hạn độ dài, hãy giảm số câu hoặc khoảng trang");
    s.status = "VALIDATING";
    s.progressTotal = s.requestedCount;
    job.pendingItems = generateItems(job, d);
  }
  if (s.status === "VALIDATING" && el >= QUEUE_MS + GEN_MS + CHECK_MS && job.pendingItems) {
    const shouldHave = Math.min(
      job.pendingItems.length,
      Math.floor((el - QUEUE_MS - GEN_MS - CHECK_MS) / SAVE_MS) + 1,
    );
    if (shouldHave > s.progressDone) {
      s.progressDone = shouldHave;
    }
    if (shouldHave >= job.pendingItems.length) {
      job.items = finalize(getDb(), job, job.pendingItems);
      job.pendingItems = null;
      finish("DONE");
    }
  }
}

const ITEM_MS = 3_000;

/** Sinh lai mot cau: ~3s, cau moi qua kiem tra, giu ban AI goc. */
function advanceItem(x: MockItemJob) {
  if (!["QUEUED", "RUNNING"].includes(x.status)) return;
  const el = Date.now() - new Date(x.createdAt).getTime();
  if (el < 800) return;
  x.status = "RUNNING";
  if (el < ITEM_MS) return;
  const job = getDb().jobs.find((j) => j.summary.id === x.parentId);
  const it = job?.items.find((i) => i.id === x.itemId);
  x.status = "DONE";
  if (!job || !it || !it.question || it.questionId != null) return;
  const q = it.question;
  it.originalQuestion ??= q;
  const key = q.questionType === "MCQ_4" ? q.correctOption : q.answerValue;
  it.question = {
    ...q,
    stem: q.stem.replace(/\s*\(bản sinh lại\)$/, "") + " (bản sinh lại)",
  };
  it.status = "ACCEPTED";
  it.rejectReason = null;
  it.verifyAnswer = key;
  it.sourceQuote = it.originalQuestion
    ? (BANK.find((b) => b.stem === it.originalQuestion!.stem)?.quote ?? it.sourceQuote)
    : it.sourceQuote;
  it.warnings = [`Đã sinh lại theo yêu cầu${x.note ? `: ${x.note}` : ""}`];
  it.reviewState = "PENDING";
  job.summary.costUsd = Math.round((usd(job.summary.costUsd) + 0.032) * 10_000) / 10_000;
  job.summary.acceptedCount = job.items.filter((i) => i.status === "ACCEPTED").length;
  job.summary.rejectedCount = job.items.length - job.summary.acceptedCount;
}

const advanceAll = () => {
  getDb().jobs.forEach(advance);
  getDb().itemJobs!.forEach(advanceItem);
  save();
};

const detail = (j: MockJob): JobDetail => ({
  job: j.summary,
  pageFrom: j.pageFrom,
  pageTo: j.pageTo,
  note: j.note,
  promptVersion: "v1",
  inputTokens: j.tokens.input,
  outputTokens: j.tokens.output,
  cacheReadTokens: j.tokens.cacheRead,
  cacheWriteTokens: j.tokens.cacheWrite,
  items: j.items,
  itemJobs: (getDb().itemJobs ?? [])
    .filter((x) => x.parentId === j.summary.id)
    .sort((a, b) => b.jobId - a.jobId)
    .filter((x, i, arr) => arr.findIndex((y) => y.itemId === x.itemId) === i)
    .map((x) => ({ itemId: x.itemId, jobId: x.jobId, status: x.status, error: x.error })),
});

function paginate<T>(all: T[], url: URL) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const size = Math.min(100, Math.max(1, Number(url.searchParams.get("size") ?? 20)));
  return {
    items: all.slice((page - 1) * size, page * size),
    page,
    size,
    totalElements: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / size)),
  };
}

const monthOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const usd = (v: number | string) => Number(v) || 0;

/** Kiem tra chung cho uoc tinh va tao (giong JobService.plan). */
function plan(req: CreateJobRequest): { pages: number; estimate: number } | Response {
  const d = getDb().documents.find((x) => x.id === req.documentId);
  if (!d) return fail(404, 7001, "Không tìm thấy tài liệu");
  if (!req.topicIds?.length) return fail(400, 1001, "Chọn ít nhất một chuyên đề");
  for (const t of req.topicIds) {
    const sid = mockTopicSubject(t);
    if (sid == null)
      return fail(400, 7010, `Yêu cầu sinh câu hỏi không hợp lệ: Chuyên đề #${t} không tồn tại`);
    if (d.subjectId != null && sid !== d.subjectId)
      return fail(400, 7010, "Yêu cầu sinh câu hỏi không hợp lệ: Chuyên đề phải cùng môn với tài liệu");
  }
  if (new Set(req.topicIds.map(mockTopicSubject)).size > 1)
    return fail(400, 7010, "Yêu cầu sinh câu hỏi không hợp lệ: Các chuyên đề phải cùng một môn");
  if (req.count < 1 || req.count > 30) return fail(400, 1001, "Số câu từ 1 đến 30");
  let pages = d.pageCount;
  if (req.pageFrom != null || req.pageTo != null) {
    if (d.mimeType !== "application/pdf")
      return fail(400, 7010, "Yêu cầu sinh câu hỏi không hợp lệ: Chỉ chọn khoảng trang với tài liệu PDF");
    const from = req.pageFrom ?? 1;
    const to = req.pageTo ?? d.pageCount;
    if (from < 1 || to > d.pageCount || from > to)
      return fail(
        400,
        7010,
        `Yêu cầu sinh câu hỏi không hợp lệ: Khoảng trang phải nằm trong 1–${d.pageCount}`,
      );
    pages = to - from + 1;
  }
  if (pages > MAX_PAGES_PER_JOB)
    return fail(
      400,
      7010,
      `Yêu cầu sinh câu hỏi không hợp lệ: Mỗi yêu cầu gửi tối đa ${MAX_PAGES_PER_JOB} trang, hãy chọn khoảng trang`,
    );
  return { pages, estimate: estimate(pages, req.count) };
}

/** Chi phi job soan bai (handlers/lesson-ai.ts dang ky) — dung chung ngan sach thang. */
export const lessonUsage = {
  get: (): { spent: number; pending: number; jobs: number } => ({ spent: 0, pending: 0, jobs: 0 }),
};

/** Kho tai lieu nguon dung chung voi soan bai. */
export const mockAiDocuments = (): SourceDocument[] => getDb().documents;
export const mockAiDisabled = () => read<number>("mock:ai-disabled") === 1;

export function budgetNumbers() {
  const month = monthOf(now());
  const jobs = getDb().jobs;
  const extra = lessonUsage.get();
  const spent = jobs
    .filter((j) => monthOf(j.summary.createdAt) === month)
    .reduce((n, j) => n + usd(j.summary.costUsd), 0);
  const pending = jobs
    .filter((j) => ["QUEUED", "RUNNING", "VALIDATING"].includes(j.summary.status))
    .reduce((n, j) => n + usd(j.summary.estimatedCostUsd), 0);
  return {
    spent: Math.round((spent + extra.spent) * 10_000) / 10_000,
    pending: Math.round((pending + extra.pending) * 10_000) / 10_000,
  };
}

const aiDisabled = () => read<number>("mock:ai-disabled") === 1;

const regenerating = (itemId: number) =>
  (getDb().itemJobs ?? []).some((x) => x.itemId === itemId && ["QUEUED", "RUNNING"].includes(x.status));

/** Cau cua job da xong, chua luu vao ngan hang. */
function openItem(params: Record<string, string | readonly string[] | undefined>) {
  const job = getDb().jobs.find((x) => x.summary.id === Number(params.id));
  if (!job || !["FROM_DOCUMENT", "SPLIT_EXAM"].includes(job.summary.mode))
    return fail(404, 7004, "Không tìm thấy yêu cầu sinh câu hỏi");
  if (job.summary.status !== "DONE")
    return fail(
      409,
      7005,
      "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu: Yêu cầu chưa chạy xong",
    );
  const item = job.items.find((i) => i.id === Number(params.itemId));
  if (!item) return fail(404, 7004, "Không tìm thấy câu trong yêu cầu");
  if (item.questionId != null)
    return fail(409, 7005, "Câu đã lưu vào ngân hàng — hãy sửa trong Ngân hàng câu hỏi");
  return { job, item };
}

const A = "/api/v1/admin/ai";

export const aigenHandlers = [
  // ---- tai lieu ----
  http.get(`${A}/documents`, ({ request }) => {
    const url = new URL(request.url);
    const sid = url.searchParams.get("subjectId");
    const mixed = url.searchParams.get("mixed") === "true";
    const list = getDb()
      .documents.filter((d) => (mixed ? d.subjectId == null : !sid || d.subjectId === Number(sid)))
      .sort((x, y) => y.id - x.id);
    return ok(paginate(list, url));
  }),
  http.get(`${A}/documents/:id`, ({ params }) => {
    const d = getDb().documents.find((x) => x.id === Number(params.id));
    return d ? ok(d) : fail(404, 7001, "Không tìm thấy tài liệu");
  }),
  http.post(`${A}/documents`, async ({ request }) => {
    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    // khong gui subjectId = de thi tong hop nhieu mon
    const rawSubject = form.get("subjectId");
    const subjectId = rawSubject == null || rawSubject === "" ? null : Number(rawSubject);
    if (form.get("rightsConfirmed") !== "true")
      return fail(400, 7011, "Cần xác nhận bạn có quyền sử dụng tài liệu này");
    if (!(file instanceof File) || file.size === 0) return fail(400, 1001, "Tệp tải lên trống");
    if (!title) return fail(400, 1001, "Tên tài liệu không được để trống");
    if (subjectId != null && (!Number.isInteger(subjectId) || subjectId < 1 || subjectId > 8))
      return fail(404, 2001, "Không tìm thấy môn học");
    const name = file.name.toLowerCase();
    if (!/\.(pdf|png|jpe?g)$/.test(name) || name.includes("matkhau"))
      return fail(
        400,
        7002,
        "Chỉ hỗ trợ tài liệu PDF (không đặt mật khẩu) hoặc ảnh PNG/JPG. File Word hãy xuất sang PDF trước",
      );
    if (file.size > 20 * 1024 * 1024)
      return fail(400, 7003, "Tài liệu vượt quá dung lượng hoặc số trang cho phép: Tối đa 20MB");
    const isImage = !name.endsWith(".pdf");
    const pageCount = isImage ? 1 : Math.max(1, Math.round(file.size / 150_000));
    if (pageCount > 100)
      return fail(
        400,
        7003,
        `Tài liệu vượt quá dung lượng hoặc số trang cho phép: Tài liệu có ${pageCount} trang, tối đa 100`,
      );
    const dup = getDb().documents.find((d) => d.fileName === file.name && d.sizeBytes === file.size);
    if (dup) return ok(dup, "Tài liệu đã có trong kho");
    const d = doc(
      ++getDb().seq,
      title.slice(0, 255),
      subjectId,
      file.name,
      pageCount,
      !isImage && !name.includes("scan"),
      file.size,
      ADMIN_ID,
      now(),
    );
    getDb().documents.push(d);
    save();
    return ok(d, "Tải tài liệu lên thành công", 201);
  }),
  http.delete(`${A}/documents/:id`, ({ params }) => {
    const id = Number(params.id);
    const d = getDb().documents.find((x) => x.id === id);
    if (!d) return fail(404, 7001, "Không tìm thấy tài liệu");
    if (getDb().jobs.some((j) => j.summary.documentId === id))
      return fail(
        409,
        7005,
        "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu: Tài liệu đã được dùng để sinh câu hỏi, không thể xóa",
      );
    getDb().documents = getDb().documents.filter((x) => x.id !== id);
    save();
    return ok(null, "Xóa tài liệu thành công");
  }),

  // ---- yeu cau sinh ----
  http.post(`${A}/jobs/estimate`, async ({ request }) => {
    if (aiDisabled()) return fail(503, 7009, "Tính năng AI chưa được bật (chưa cấu hình khóa API)");
    const req = (await request.json()) as CreateJobRequest;
    const p = plan(req);
    if (p instanceof Response) return p;
    const { spent, pending } = budgetNumbers();
    return ok({
      pages: p.pages,
      estimatedCostUsd: p.estimate,
      monthSpentUsd: spent,
      pendingEstimateUsd: pending,
      budgetUsd: BUDGET,
      withinBudget: spent + pending + p.estimate <= BUDGET,
    });
  }),
  http.post(`${A}/jobs`, async ({ request }) => {
    if (aiDisabled()) return fail(503, 7009, "Tính năng AI chưa được bật (chưa cấu hình khóa API)");
    const req = (await request.json()) as CreateJobRequest;
    const p = plan(req);
    if (p instanceof Response) return p;
    const { spent, pending } = budgetNumbers();
    if (spent + pending + p.estimate > BUDGET)
      return fail(
        422,
        7006,
        `Đã vượt ngân sách AI của tháng này: Đã dùng $${spent.toFixed(2)}, đang chờ $${pending.toFixed(2)}, yêu cầu này ước tính $${p.estimate.toFixed(2)} trên ngân sách $${BUDGET.toFixed(2)}`,
      );
    const d = getDb().documents.find((x) => x.id === req.documentId)!;
    const t = now();
    const job: MockJob = {
      summary: {
        id: ++getDb().seq,
        documentId: d.id,
        documentTitle: d.title,
        mode: req.mode,
        status: "QUEUED",
        subjectId: d.subjectId ?? mockTopicSubject(req.topicIds[0]) ?? 1,
        topicIds: req.topicIds,
        questionType: req.questionType ?? null,
        difficulty: req.difficulty ?? null,
        grade: req.grade,
        requestedCount: req.count,
        acceptedCount: 0,
        savedCount: 0,
        rejectedCount: 0,
        progressDone: 0,
        progressTotal: 0,
        model: MODEL,
        estimatedCostUsd: p.estimate,
        costUsd: 0,
        error: null,
        requestedBy: ADMIN_ID,
        createdAt: t,
        startedAt: null,
        finishedAt: null,
      },
      pageFrom: req.pageFrom ?? null,
      pageTo: req.pageTo ?? null,
      note: req.note ?? null,
      tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      cancelRequested: false,
      pendingItems: null,
      items: [],
    };
    getDb().jobs.push(job);
    save();
    return ok(detail(job), "Đã xếp hàng yêu cầu sinh câu hỏi", 201);
  }),
  http.get(`${A}/jobs`, ({ request }) => {
    advanceAll();
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const list = getDb()
      .jobs.map((j) => j.summary)
      .filter((s) => !status || s.status === status)
      .sort((x, y) => y.id - x.id);
    return ok(paginate(list, url));
  }),
  http.get(`${A}/jobs/:id`, ({ params }) => {
    advanceAll();
    const j = getDb().jobs.find((x) => x.summary.id === Number(params.id));
    return j ? ok(detail(j)) : fail(404, 7004, "Không tìm thấy yêu cầu sinh câu hỏi");
  }),
  http.post(`${A}/jobs/:id/cancel`, ({ params }) => {
    advanceAll();
    const j = getDb().jobs.find((x) => x.summary.id === Number(params.id));
    if (!j) return fail(404, 7004, "Không tìm thấy yêu cầu sinh câu hỏi");
    const s = j.summary;
    if (s.status === "QUEUED") {
      s.status = "CANCELLED";
      s.finishedAt = now();
    } else if (s.status === "RUNNING" || s.status === "VALIDATING") {
      j.cancelRequested = true;
    } else {
      return fail(
        409,
        7005,
        "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu: Yêu cầu đã kết thúc",
      );
    }
    save();
    return ok(detail(j), "Đã gửi yêu cầu hủy");
  }),
  http.post(`${A}/jobs/:id/retry`, ({ params }) => {
    const j = getDb().jobs.find((x) => x.summary.id === Number(params.id));
    if (!j) return fail(404, 7004, "Không tìm thấy yêu cầu sinh câu hỏi");
    const s = j.summary;
    if (!(s.status === "FAILED" || s.status === "CANCELLED") || (s.savedCount ?? 0) > 0)
      return fail(
        409,
        7005,
        "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu: Chỉ chạy lại yêu cầu lỗi hoặc đã hủy chưa có câu nào vào ngân hàng",
      );
    Object.assign(s, {
      status: "QUEUED",
      error: null,
      progressDone: 0,
      progressTotal: 0,
      rejectedCount: 0,
      createdAt: now(),
      startedAt: null,
      finishedAt: null,
      // demo: chay lai yeu cau loi vi qua nhieu cau -> giam con 10 cau de thanh cong
      requestedCount: s.requestedCount >= 25 ? 10 : s.requestedCount,
    });
    j.cancelRequested = false;
    j.items = [];
    j.pendingItems = null;
    save();
    return ok(detail(j), "Đã xếp hàng chạy lại");
  }),
  // ---- duyet cau truoc khi vao ngan hang ----
  http.post(`${A}/jobs/:id/items/:itemId/review`, async ({ params, request }) => {
    advanceAll();
    const r = openItem(params);
    if (r instanceof Response) return r;
    const b = (await request.json()) as {
      state: "KEPT" | "DISCARDED" | "PENDING";
      acknowledgeWarnings?: boolean;
    };
    if (b.state === "KEPT") {
      if (regenerating(r.item.id)) return fail(409, 7005, "Câu này đang được AI sinh lại, hãy chờ xong");
      if (r.item.status === "REJECTED_RULES")
        return fail(409, 7005, "Câu vi phạm quy tắc nội dung, hãy Sửa hoặc Sinh lại thay vì giữ nguyên");
      if (r.item.status !== "ACCEPTED" && !b.acknowledgeWarnings)
        return fail(
          409,
          7005,
          "Câu bị loại ở bước kiểm tra tự động, hãy xem lý do và xác nhận trước khi giữ",
        );
      if (r.item.reviewState !== "EDITED") r.item.reviewState = "KEPT";
    } else r.item.reviewState = b.state;
    save();
    return ok(detail(r.job), "Đã cập nhật trạng thái câu");
  }),
  http.put(`${A}/jobs/:id/items/:itemId`, async ({ params, request }) => {
    advanceAll();
    const r = openItem(params);
    if (r instanceof Response) return r;
    if (regenerating(r.item.id)) return fail(409, 7005, "Câu này đang được AI sinh lại, hãy chờ xong");
    const b = (await request.json()) as UpdateItemRequest;
    const mcq = b.questionType === "MCQ_4";
    const opts = (b.options ?? []).map((o) => o.trim());
    const why = !b.stem?.trim()
      ? "Đề bài trống"
      : mcq && (opts.length !== 4 || opts.some((o) => !o))
        ? "Câu trắc nghiệm cần đúng 4 phương án"
        : mcq && new Set(opts.map((o) => o.toLowerCase())).size !== 4
          ? "Có hai phương án trùng nhau"
          : mcq && !["A", "B", "C", "D"].includes(b.correctOption ?? "")
            ? "Thiếu đáp án đúng A–D"
            : !mcq && !/^-?\d+([.,]\d+)?(\/\d+)?$/.test((b.answerValue ?? "").trim())
              ? "Đáp án câu điền phải là một số (số nguyên, thập phân hoặc phân số)"
              : !r.job.summary.topicIds.includes(b.topicId)
                ? "Chuyên đề AI chọn không thuộc yêu cầu"
                : null;
    if (why) return fail(400, 7010, `Yêu cầu sinh câu hỏi không hợp lệ: ${why}`);
    const it = r.item;
    it.originalQuestion ??= it.question;
    it.question = {
      questionType: b.questionType,
      difficulty: b.difficulty,
      grade: r.job.summary.grade,
      topicId: b.topicId,
      stem: b.stem.trim(),
      options: mcq ? opts : [],
      correctOption: mcq ? (b.correctOption ?? "") : "",
      answerValue: mcq ? "" : (b.answerValue ?? "").trim(),
      solution: b.solution?.trim() ?? "",
      distractorNotes: it.question?.distractorNotes ?? [],
    };
    const quoteKnown = BANK.some((t) => t.quote === b.sourceQuote?.trim());
    it.warnings = [
      ...(b.sourceQuote?.trim() && !quoteKnown
        ? [`Đoạn trích nguồn không khớp nội dung trang ${b.sourcePage ?? "?"} (độ khớp 40%)`]
        : []),
      "Đã sửa tay — chưa giải lại độc lập, hãy kiểm tra kỹ đáp án",
    ];
    Object.assign(it, {
      status: "ACCEPTED",
      rejectReason: null,
      verifyAnswer: null,
      sourcePage: b.sourcePage,
      sourceQuote: b.sourceQuote?.trim() || null,
      reviewState: "EDITED",
    });
    r.job.summary.acceptedCount = r.job.items.filter((i) => i.status === "ACCEPTED").length;
    r.job.summary.rejectedCount = r.job.items.length - r.job.summary.acceptedCount;
    save();
    return ok(detail(r.job), "Đã lưu câu đã sửa");
  }),
  http.post(`${A}/jobs/:id/items/:itemId/regenerate`, async ({ params, request }) => {
    advanceAll();
    if (aiDisabled()) return fail(503, 7009, "Tính năng AI chưa được bật (chưa cấu hình khóa API)");
    const r = openItem(params);
    if (r instanceof Response) return r;
    if (regenerating(r.item.id)) return fail(409, 7005, "Câu này đang được AI sinh lại, hãy chờ xong");
    const b = ((await request.json().catch(() => ({}))) ?? {}) as { note?: string | null };
    getDb().itemJobs!.push({
      jobId: ++getDb().seq,
      parentId: r.job.summary.id,
      itemId: r.item.id,
      note: b.note?.trim() || null,
      status: "QUEUED",
      error: null,
      createdAt: now(),
    });
    save();
    return ok(detail(r.job), "Đã xếp hàng sinh lại câu", 201);
  }),
  http.post(`${A}/jobs/:id/save`, ({ params }) => {
    advanceAll();
    const j = getDb().jobs.find((x) => x.summary.id === Number(params.id));
    if (!j || j.summary.status !== "DONE")
      return fail(
        409,
        7005,
        "Thao tác không hợp lệ với trạng thái hiện tại của yêu cầu: Yêu cầu chưa chạy xong",
      );
    const r = saveApproved(j, ADMIN_ID);
    save();
    return ok({ ...r, job: detail(j) }, "Đã lưu câu vào ngân hàng");
  }),
  http.get(`${A}/documents/:id/pages`, ({ params, request }) => {
    const d = getDb().documents.find((x) => x.id === Number(params.id));
    if (!d) return fail(404, 7001, "Không tìm thấy tài liệu");
    if (!d.hasTextLayer) return ok([]);
    const url = new URL(request.url);
    const from = Math.max(1, Number(url.searchParams.get("from")) || 1);
    const to = Math.min(d.pageCount, Number(url.searchParams.get("to")) || from + 2);
    const out = [];
    for (let p = from; p <= to; p++) {
      const quotes = BANK.map((t) => t.quote);
      out.push({
        pageNo: p,
        text: `${d.title} — trang ${p}\n\n${quotes.join(" ")}\n\nVí dụ minh họa và bài tập tự luyện ở cuối mục.`,
      });
    }
    return ok(out);
  }),

  // ---- chi phi ----
  http.get(`${A}/usage`, ({ request }) => {
    advanceAll();
    const month = new URL(request.url).searchParams.get("month") || monthOf(now());
    const jobs = getDb().jobs.filter((j) => monthOf(j.summary.createdAt) === month);
    const byUser = new Map<number, { userId: number; jobCount: number; costUsd: number }>();
    for (const j of jobs) {
      const u = byUser.get(j.summary.requestedBy) ?? {
        userId: j.summary.requestedBy,
        jobCount: 0,
        costUsd: 0,
      };
      u.jobCount++;
      u.costUsd = Math.round((u.costUsd + usd(j.summary.costUsd)) * 10_000) / 10_000;
      byUser.set(u.userId, u);
    }
    const { pending } = budgetNumbers();
    const questionSpent = Math.round(jobs.reduce((n, j) => n + usd(j.summary.costUsd), 0) * 10_000) / 10_000;
    const lesson = month === monthOf(now()) ? lessonUsage.get() : { spent: 0, pending: 0, jobs: 0 };
    return ok({
      month,
      budgetUsd: BUDGET,
      spentUsd: Math.round((questionSpent + lesson.spent) * 10_000) / 10_000,
      questionSpentUsd: questionSpent,
      lessonSpentUsd: lesson.spent,
      questionJobCount: jobs.length,
      lessonJobCount: lesson.jobs,
      pendingEstimateUsd: month === monthOf(now()) ? pending : 0,
      jobCount: jobs.length,
      acceptedCount: jobs.reduce((n, j) => n + j.summary.acceptedCount, 0),
      inputTokens: jobs.reduce((n, j) => n + j.tokens.input, 0),
      outputTokens: jobs.reduce((n, j) => n + j.tokens.output, 0),
      byUser: [...byUser.values()].sort((x, y) => y.costUsd - x.costUsd),
    });
  }),
];
