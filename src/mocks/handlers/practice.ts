import { http, HttpResponse } from "msw";
import type { Difficulty } from "@/features/learning/types";
import type {
  AnswerItem,
  CreatePracticeRequest,
  OptionLabel,
  PracticeQuestion,
  PracticeState,
  PracticeSummary,
  WrongBookEntry,
} from "@/features/practice/types";
import { normalizeFillIn } from "@/lib/fillin/normalize";
import * as fx from "../fixtures/student";

/**
 * Du lieu gia luyen tap + so cau sai (/api/v1/practices, /api/v1/wrong-book), hinh dang khop backend learning.
 * - Ngan hang gia ~24 cau Toan (+ 2 cau Vat li); chon chuyen de cha la gom ca chuyen de con.
 * - Chuyen de khong co cau (vd Dia li) -> 6004. Loc muc do qua hep cung co the 6004.
 * - Co san 1 luot Tinh gio dang lam (con ~6 phut) + 3 luot da xong trong lich su.
 * - Xoa du lieu gia: localStorage.removeItem("mock:practice-db").
 */
const ok = <T>(data: T, message = "Thao tác thành công", status = 200) =>
  HttpResponse.json({ code: status, message, data }, { status });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });

interface BankQ {
  id: number;
  topicId: number;
  subjectCode: string;
  difficulty: Difficulty;
  type: "MCQ_4" | "FILL_IN";
  stem: string;
  options?: string[];
  correct?: OptionLabel;
  answer?: string;
  solution: string;
}

const mcq = (
  id: number,
  topicId: number,
  difficulty: Difficulty,
  stem: string,
  options: string[],
  correct: OptionLabel,
  solution: string,
  subjectCode = "MATH",
): BankQ => ({ id, topicId, subjectCode, difficulty, type: "MCQ_4", stem, options, correct, solution });
const fill = (
  id: number,
  topicId: number,
  difficulty: Difficulty,
  stem: string,
  answer: string,
  solution: string,
): BankQ => ({
  id,
  topicId,
  subjectCode: "MATH",
  difficulty,
  type: "FILL_IN",
  stem,
  answer,
  solution,
});

const BANK: BankQ[] = [
  mcq(
    501,
    34,
    "RECOGNITION",
    "Cho $\\log_2 x = 3$. Tính $x$.",
    ["6", "8", "9", "5"],
    "B",
    "Ta có $\\log_2 x = 3 \\Leftrightarrow x = 2^3 = 8$. Vậy chọn **B**.",
  ),
  mcq(
    502,
    34,
    "COMPREHENSION",
    "Giá trị của biểu thức $\\log_2 8 + \\log_3 27$ bằng bao nhiêu?",
    ["5", "6", "7", "9"],
    "B",
    "$\\log_2 8 = \\log_2 2^3 = 3$ và $\\log_3 27 = 3$. Vậy tổng bằng $6$.",
  ),
  mcq(
    503,
    34,
    "APPLICATION",
    "Nghiệm của phương trình $2^{x+1} = 16$ là",
    ["$x = 3$", "$x = 4$", "$x = 2$", "$x = 5$"],
    "A",
    "$2^{x+1} = 2^4 \\Leftrightarrow x + 1 = 4 \\Leftrightarrow x = 3$.",
  ),
  fill(
    504,
    34,
    "APPLICATION",
    "Tìm $x$ biết $\\log_3 (x - 1) = 2$.",
    "10",
    "$x - 1 = 3^2 = 9 \\Rightarrow x = 10$.",
  ),
  mcq(
    505,
    34,
    "HIGH_APPLICATION",
    "Tập nghiệm của phương trình $\\log_2 x + \\log_2 (x - 2) = 3$ là",
    ["$\\{4\\}$", "$\\{-2; 4\\}$", "$\\{2\\}$", "$\\varnothing$"],
    "A",
    "Điều kiện $x > 2$. Phương trình $\\Leftrightarrow x(x-2) = 8 \\Leftrightarrow x = 4$ hoặc $x = -2$ (loại).",
  ),
  mcq(
    511,
    35,
    "COMPREHENSION",
    "Tập nghiệm của bất phương trình $3^x > 9$ là",
    ["$(2; +\\infty)$", "$(-\\infty; 2)$", "$[2; +\\infty)$", "$(3; +\\infty)$"],
    "A",
    "$3^x > 3^2 \\Leftrightarrow x > 2$ (cơ số $3 > 1$).",
  ),
  fill(
    512,
    35,
    "APPLICATION",
    "Có bao nhiêu số nguyên $x$ thỏa mãn $2^x \\le 32$ và $x \\ge 1$?",
    "5",
    "$2^x \\le 2^5 \\Leftrightarrow x \\le 5$, kết hợp $x \\ge 1$ được $x \\in \\{1;2;3;4;5\\}$.",
  ),
  fill(
    521,
    36,
    "APPLICATION",
    "Một người gửi 100 triệu đồng với lãi suất $6\\%$/năm (lãi kép). Sau ít nhất bao nhiêu năm số tiền vượt 150 triệu đồng?",
    "7",
    "$100 \\cdot 1{,}06^n > 150 \\Leftrightarrow n > \\log_{1{,}06} 1{,}5 \\approx 6{,}96$ nên $n = 7$.",
  ),
  mcq(
    531,
    37,
    "RECOGNITION",
    "Hàm số $y = x^3 - 3x$ đồng biến trên khoảng nào?",
    ["$(-1; 1)$", "$(1; +\\infty)$", "$(-\\infty; 1)$", "$(0; 2)$"],
    "B",
    "$y' = 3x^2 - 3 > 0 \\Leftrightarrow |x| > 1$.",
  ),
  mcq(
    532,
    37,
    "COMPREHENSION",
    "Cho hàm số $y = 2x^3 - 3x^2 - 12x + 5$. Điểm cực đại của hàm số là",
    ["$x = -1$", "$x = 2$", "$x = 1$", "$x = -2$"],
    "A",
    "$y' = 6x^2 - 6x - 12 = 0 \\Leftrightarrow x = -1$ hoặc $x = 2$; $y'$ đổi dấu từ dương sang âm tại $x = -1$.",
  ),
  fill(
    533,
    37,
    "APPLICATION",
    "Cho hàm số $y = x^3 - 3x + 2$. Tính giá trị lớn nhất của hàm số trên đoạn $[-2; 2]$.",
    "4",
    "$y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. $y(-2) = 0$, $y(-1) = 4$, $y(1) = 0$, $y(2) = 4$. Giá trị lớn nhất là $4$.",
  ),
  mcq(
    534,
    37,
    "RECOGNITION",
    "Đồ thị hàm số $y = \\dfrac{2x - 1}{x + 1}$ có tiệm cận ngang là",
    ["$y = -1$", "$y = 2$", "$x = -1$", "$y = \\tfrac{1}{2}$"],
    "B",
    "$\\lim_{x \\to \\pm\\infty} y = 2$.",
  ),
  mcq(
    535,
    37,
    "HIGH_APPLICATION",
    "Tìm tất cả giá trị thực của $m$ để hàm số $y = x^4 - 2mx^2 + 1$ có ba điểm cực trị.",
    ["$m > 0$", "$m < 0$", "$m \\ge 0$", "$m \\ne 0$"],
    "A",
    "$y' = 4x(x^2 - m)$ có ba nghiệm phân biệt $\\Leftrightarrow m > 0$.",
  ),
  mcq(
    536,
    37,
    "COMPREHENSION",
    "Tìm tập xác định của hàm số $y = \\sqrt{x - 2}$.",
    ["$[2; +\\infty)$", "$(2; +\\infty)$", "$\\mathbb{R}$", "$(-\\infty; 2]$"],
    "A",
    "Điều kiện $x - 2 \\ge 0 \\Leftrightarrow x \\ge 2$.",
  ),
  mcq(
    541,
    38,
    "APPLICATION",
    "Số giao điểm của đồ thị $y = x^3 - 3x + 1$ với trục hoành là",
    ["1", "2", "3", "0"],
    "C",
    "$y_{CĐ} = 3 > 0$, $y_{CT} = -1 < 0$ nên cắt trục hoành tại 3 điểm.",
  ),
  mcq(
    542,
    38,
    "HIGH_APPLICATION",
    "Có bao nhiêu giá trị nguyên của $m$ để phương trình $x^3 - 3x = m$ có ba nghiệm phân biệt?",
    ["3", "4", "5", "2"],
    "A",
    "Cần $-2 < m < 2$, có 3 giá trị nguyên.",
  ),
  mcq(
    551,
    39,
    "RECOGNITION",
    "Cấp số cộng có $u_1 = 2$, $d = 3$. Tính $u_5$.",
    ["14", "17", "11", "15"],
    "A",
    "$u_5 = u_1 + 4d = 2 + 12 = 14$.",
  ),
  fill(
    552,
    39,
    "COMPREHENSION",
    "Tính tổng 10 số hạng đầu của cấp số cộng có $u_1 = 1$, $d = 2$.",
    "100",
    "$S_{10} = \\dfrac{10}{2}(2u_1 + 9d) = 5 \\cdot 20 = 100$.",
  ),
  mcq(
    561,
    40,
    "COMPREHENSION",
    "Môđun của số phức $z = 3 - 4i$ là",
    ["5", "7", "1", "25"],
    "A",
    "$|z| = \\sqrt{9 + 16} = 5$.",
  ),
  mcq(
    571,
    41,
    "APPLICATION",
    "Khối chóp có diện tích đáy $6$ và chiều cao $5$ có thể tích là",
    ["10", "30", "15", "11"],
    "A",
    "$V = \\tfrac{1}{3} B h = \\tfrac{1}{3} \\cdot 6 \\cdot 5 = 10$.",
  ),
  mcq(
    581,
    31,
    "COMPREHENSION",
    "Gieo một con xúc xắc cân đối. Xác suất xuất hiện mặt chẵn là",
    ["$\\tfrac{1}{2}$", "$\\tfrac{1}{3}$", "$\\tfrac{1}{6}$", "$\\tfrac{2}{3}$"],
    "A",
    "Có 3 mặt chẵn trong 6 mặt.",
  ),
  mcq(
    582,
    31,
    "APPLICATION",
    "Có bao nhiêu số tự nhiên gồm 4 chữ số đôi một khác nhau lập từ các chữ số 1, 2, 3, 4, 5, 6?",
    ["120", "240", "360", "720"],
    "C",
    "$A_6^4 = 6 \\cdot 5 \\cdot 4 \\cdot 3 = 360$.",
  ),
  mcq(
    591,
    71,
    "RECOGNITION",
    "Một vật dao động điều hòa với phương trình $x = 5\\cos(2\\pi t)$ cm. Biên độ dao động là",
    ["5 cm", "10 cm", "2 cm", "$2\\pi$ cm"],
    "A",
    "Biên độ $A = 5$ cm.",
    "PHYSICS",
  ),
  mcq(
    592,
    71,
    "COMPREHENSION",
    "Chu kì của dao động $x = 4\\cos(\\pi t)$ cm là",
    ["2 s", "1 s", "$\\pi$ s", "4 s"],
    "A",
    "$\\omega = \\pi \\Rightarrow T = 2\\pi / \\omega = 2$ s.",
    "PHYSICS",
  ),
];
const bankById = new Map(BANK.map((q) => [q.id, q]));

// ---------------- trang thai ----------------

interface MockPractice {
  id: number;
  type: PracticeState["type"];
  mode: PracticeState["mode"];
  status: PracticeState["status"];
  autoCompleted: boolean;
  startedAt: string;
  deadline: string | null;
  completedAt: string | null;
  questions: {
    qid: number;
    chosen: OptionLabel | null;
    filled: string | null;
    timeMs: number;
    correct: boolean | null;
  }[];
}

interface WrongRow {
  qid: number;
  wrongCount: number;
  correctStreak: number;
  lastWrongAt: string;
  mastered: boolean;
}

interface PracticeDb {
  seq: number;
  practices: MockPractice[];
  wrong: WrongRow[];
}

const KEY = "mock:practice-db";
const read = (): PracticeDb | null => {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? (JSON.parse(raw) as PracticeDb) : null;
  } catch {
    return null;
  }
};
const write = () => {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(db));
  } catch {
    // bo qua
  }
};

const MIN = 60_000;
const DAY = 86_400_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

function seed(): PracticeDb {
  const done = (
    id: number,
    type: MockPractice["type"],
    mode: MockPractice["mode"],
    qids: number[],
    wrongIdx: number[],
    msAgo: number,
    auto = false,
  ): MockPractice => ({
    id,
    type,
    mode,
    status: "COMPLETED",
    autoCompleted: auto,
    startedAt: ago(msAgo),
    deadline: mode === "TIMED" ? ago(msAgo - qids.length * 90_000) : null,
    completedAt: ago(msAgo - 12 * MIN),
    questions: qids.map((qid, i) => {
      const q = bankById.get(qid)!;
      const wrong = wrongIdx.includes(i);
      return {
        qid,
        chosen: q.type === "MCQ_4" ? (wrong ? (q.correct === "A" ? "C" : "A") : q.correct!) : null,
        filled: q.type === "FILL_IN" ? (wrong ? "3" : q.answer!) : null,
        timeMs: 25_000 + i * 4_000,
        correct: !wrong,
      };
    }),
  });
  const inProgress: MockPractice = {
    id: 104,
    type: "TOPIC",
    mode: "TIMED",
    status: "IN_PROGRESS",
    autoCompleted: false,
    startedAt: ago(9 * MIN),
    deadline: new Date(Date.now() + 6 * MIN).toISOString(),
    completedAt: null,
    questions: [531, 532, 533, 534, 535, 536, 541, 542, 551, 552].map((qid, i) => {
      const q = bankById.get(qid)!;
      return {
        qid,
        chosen: i < 4 && q.type === "MCQ_4" ? q.correct! : null,
        filled: i < 4 && q.type === "FILL_IN" ? "4" : null,
        timeMs: i < 4 ? 40_000 : 0,
        correct: null,
      };
    }),
  };
  const wrong: WrongRow[] = [505, 535, 503, 542, 512, 521, 591, 582, 533, 552, 561, 571].map((qid, i) => ({
    qid,
    wrongCount: 1 + ((i * 7) % 3),
    correctStreak: i % 3 === 0 ? 1 : 0,
    lastWrongAt: ago((i + 1) * DAY * 0.9),
    mastered: false,
  }));
  return {
    seq: 200,
    practices: [
      done(
        101,
        "TOPIC",
        "LEARN",
        [501, 502, 503, 504, 505, 511, 512, 521, 551, 552],
        [0, 4, 7, 9],
        3 * DAY,
        false,
      ),
      done(
        102,
        "TOPIC",
        "TIMED",
        [531, 532, 533, 534, 535, 536, 541, 542, 551, 561],
        [2, 6, 8],
        2 * DAY,
        true,
      ),
      done(103, "WRONG_BOOK", "LEARN", [505, 535, 503, 542, 512, 521, 591, 582, 533, 552], [1, 3], DAY),
      inProgress,
    ],
    wrong,
  };
}

let db: PracticeDb | null = null;
const getDb = (): PracticeDb => (db ??= read() ?? seed());

// ---------------- tien ich ----------------

function descendants(ids: number[]): Set<number> {
  const out = new Set<number>();
  const walk = (nodes: (typeof fx.trees)[string], inside: boolean) =>
    nodes.forEach((n) => {
      const hit = inside || ids.includes(n.id);
      if (hit) out.add(n.id);
      walk(n.children, hit);
    });
  Object.values(fx.trees).forEach((t) => walk(t, false));
  return out;
}

const isCorrect = (q: BankQ, chosen: string | null, filled: string | null) =>
  q.type === "MCQ_4"
    ? chosen === q.correct
    : normalizeFillIn(filled ?? "") === normalizeFillIn(q.answer ?? "") && !!filled;

const feedbackOf = (q: BankQ, correct: boolean) => ({
  correct,
  correctOption: q.type === "MCQ_4" ? q.correct! : null,
  answerValue: q.type === "FILL_IN" ? q.answer! : null,
  solution: q.solution,
});

function view(p: MockPractice): PracticeState {
  const completed = p.status !== "IN_PROGRESS";
  const correctCount = p.questions.filter((q) => q.correct).length;
  const answered = p.questions.filter((q) => q.chosen || q.filled).length;
  const questions: PracticeQuestion[] = p.questions.map((pq, i) => {
    const q = bankById.get(pq.qid)!;
    const reveal = (completed && p.status === "COMPLETED") || (p.mode === "LEARN" && pq.correct != null);
    return {
      number: i + 1,
      questionId: q.id,
      type: q.type,
      stem: q.stem,
      options: q.options
        ? q.options.map((content, k) => ({ label: "ABCD"[k] as OptionLabel, content }))
        : null,
      passage: null,
      chosen: pq.chosen,
      filled: pq.filled,
      timeMs: pq.timeMs,
      answered: !!(pq.chosen || pq.filled),
      feedback: reveal ? feedbackOf(q, !!pq.correct) : null,
    };
  });
  const start = new Date(p.startedAt).getTime();
  return {
    practiceId: p.id,
    type: p.type,
    mode: p.mode,
    status: p.status,
    autoCompleted: p.autoCompleted,
    questionCount: p.questions.length,
    answeredCount: answered,
    correctCount: p.status === "COMPLETED" || p.mode === "LEARN" ? correctCount : null,
    percent: p.status === "COMPLETED" ? Math.round((correctCount * 1000) / p.questions.length) / 10 : null,
    startedAt: p.startedAt,
    deadline: p.deadline,
    completedAt: p.completedAt,
    durationSeconds: p.completedAt ? Math.round((new Date(p.completedAt).getTime() - start) / 1000) : null,
    serverTime: new Date().toISOString(),
    questions,
  };
}

/** Cham toan bo + cap nhat so cau sai (backend ghi nhan khi hoan thanh). */
function complete(p: MockPractice, auto: boolean) {
  const d = getDb();
  for (const pq of p.questions) {
    const q = bankById.get(pq.qid)!;
    if (pq.correct == null) pq.correct = isCorrect(q, pq.chosen, pq.filled);
    const answered = !!(pq.chosen || pq.filled);
    let row = d.wrong.find((w) => w.qid === pq.qid);
    if (!pq.correct && answered) {
      if (!row)
        d.wrong.push(
          (row = { qid: pq.qid, wrongCount: 0, correctStreak: 0, lastWrongAt: "", mastered: false }),
        );
      row.wrongCount++;
      row.correctStreak = 0;
      row.mastered = false;
      row.lastWrongAt = new Date().toISOString();
    } else if (pq.correct && row && !row.mastered) {
      row.correctStreak++;
      if (row.correctStreak >= 2) row.mastered = true;
    }
  }
  p.status = "COMPLETED";
  p.autoCompleted = auto;
  p.completedAt = new Date().toISOString();
}

/** TIMED qua gio -> tu nop (giong PracticeExpiryScheduler + kiem tra khi doc). */
function expire(p: MockPractice) {
  if (p.status === "IN_PROGRESS" && p.deadline && Date.now() > new Date(p.deadline).getTime() + 5_000) {
    complete(p, true);
    p.completedAt = p.deadline;
    write();
  }
}

const find = (id: unknown) => getDb().practices.find((p) => p.id === Number(id));
const notFound = () => fail(404, 6001, "Không tìm thấy lượt luyện tập");
const finished = () => fail(409, 6006, "Lượt luyện tập đã kết thúc");

function paginate<T>(all: T[], url: URL, def = 10) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const size = Math.min(100, Math.max(1, Number(url.searchParams.get("size") ?? def)));
  return {
    items: all.slice((page - 1) * size, page * size),
    page,
    size,
    totalElements: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / size)),
  };
}

const A = "/api/v1/practices";

export const practiceHandlers = [
  http.post(A, async ({ request }) => {
    const b = (await request.json()) as CreatePracticeRequest;
    const d = getDb();
    if (!b.count || b.count < 1 || b.count > 50) return fail(400, 1001, "Số câu từ 1 đến 50");
    let pool: BankQ[];
    if (b.type === "TOPIC") {
      if (!b.topicIds?.length)
        return fail(
          400,
          6002,
          "Yêu cầu luyện tập không hợp lệ: Luyện tập theo chuyên đề cần chọn ít nhất một chuyên đề",
        );
      const scope = descendants(b.topicIds);
      if (scope.size === 0) return fail(400, 6003, "Chuyên đề luyện tập không tồn tại");
      pool = BANK.filter(
        (q) =>
          scope.has(q.topicId) &&
          (!!b.questionIds?.length || !b.difficulties?.length || b.difficulties.includes(q.difficulty)),
      );
      if (b.questionIds?.length) {
        // "Tu kiem tra nhanh" cua bai hoc: dung cac cau chi dinh theo thu tu
        const byId = new Map(pool.map((q) => [q.id, q]));
        pool = [...new Set(b.questionIds)].map((id) => byId.get(id)).filter((q): q is BankQ => !!q);
      }
      // uu tien cau chua lam bao gio
      const done = new Set(d.practices.flatMap((p) => p.questions.map((q) => q.qid)));
      if (!b.questionIds?.length) pool.sort((x, y) => Number(done.has(x.id)) - Number(done.has(y.id)));
    } else {
      const active = d.wrong.filter(
        (w) => !w.mastered && (!b.subjectCode || bankById.get(w.qid)?.subjectCode === b.subjectCode),
      );
      if (!active.length) return fail(422, 6005, "Sổ câu sai đang trống");
      pool = active
        .sort((x, y) => y.wrongCount - x.wrongCount || x.lastWrongAt.localeCompare(y.lastWrongAt))
        .map((w) => bankById.get(w.qid)!)
        .filter(Boolean);
    }
    if (!pool.length) return fail(422, 6004, "Chưa có câu hỏi đã duyệt cho phạm vi luyện tập này");
    const picked = pool.slice(0, b.count);
    const now = Date.now();
    const p: MockPractice = {
      id: ++d.seq,
      type: b.type,
      mode: b.mode,
      status: "IN_PROGRESS",
      autoCompleted: false,
      startedAt: new Date(now).toISOString(),
      deadline:
        b.mode === "TIMED"
          ? new Date(
              now + (b.timeLimitMinutes ? b.timeLimitMinutes * MIN : picked.length * 90_000),
            ).toISOString()
          : null,
      completedAt: null,
      questions: picked.map((q) => ({ qid: q.id, chosen: null, filled: null, timeMs: 0, correct: null })),
    };
    d.practices.push(p);
    write();
    return ok(view(p), "Tạo lượt luyện tập thành công", 201);
  }),

  http.get(A, ({ request }) => {
    const d = getDb();
    d.practices.forEach(expire);
    const list: PracticeSummary[] = [...d.practices]
      .sort((x, y) => y.startedAt.localeCompare(x.startedAt))
      .map((p) => {
        const v = view(p);
        return {
          practiceId: p.id,
          type: p.type,
          mode: p.mode,
          status: p.status,
          questionCount: v.questionCount,
          correctCount: p.status === "COMPLETED" ? v.correctCount : null,
          startedAt: p.startedAt,
          completedAt: p.completedAt,
        };
      });
    return ok(paginate(list, new URL(request.url)));
  }),

  http.get(`${A}/:id`, ({ params }) => {
    const p = find(params.id);
    if (!p) return notFound();
    expire(p);
    return ok(view(p));
  }),

  http.post(`${A}/:id/answers`, async ({ params, request }) => {
    const p = find(params.id);
    if (!p) return notFound();
    if (p.status !== "IN_PROGRESS") return finished();
    if (p.mode !== "LEARN") return fail(400, 6007, "Thao tác không đúng với chế độ luyện tập");
    const b = (await request.json()) as AnswerItem;
    const pq = p.questions.find((q) => q.qid === b.questionId);
    if (!pq) return fail(400, 6009, "Câu hỏi không thuộc lượt luyện tập");
    if (pq.correct != null) return fail(409, 6008, "Câu này đã được trả lời");
    const q = bankById.get(pq.qid)!;
    if ((q.type === "MCQ_4" && !b.chosen) || (q.type === "FILL_IN" && !b.filled?.trim()))
      return fail(400, 6010, "Câu trắc nghiệm cần lựa chọn A–D, câu điền cần đáp án điền");
    pq.chosen = b.chosen ?? null;
    pq.filled = b.filled ?? null;
    pq.timeMs = b.timeMs ?? 0;
    pq.correct = isCorrect(q, pq.chosen, pq.filled);
    write();
    return ok(feedbackOf(q, pq.correct));
  }),

  http.put(`${A}/:id/answers`, async ({ params, request }) => {
    const p = find(params.id);
    if (!p) return notFound();
    expire(p);
    if (p.status !== "IN_PROGRESS") return finished();
    if (p.mode !== "TIMED") return fail(400, 6007, "Thao tác không đúng với chế độ luyện tập");
    if (p.deadline && Date.now() > new Date(p.deadline).getTime() + 5_000)
      return fail(422, 6011, "Đã hết thời gian làm bài luyện tập");
    const b = (await request.json()) as { answers: AnswerItem[] };
    for (const a of b.answers ?? []) {
      const pq = p.questions.find((q) => q.qid === a.questionId);
      if (!pq) return fail(400, 6009, "Câu hỏi không thuộc lượt luyện tập");
      pq.chosen = a.chosen ?? null;
      pq.filled = a.filled ?? null;
      pq.timeMs = a.timeMs ?? pq.timeMs;
    }
    write();
    return ok({ saved: b.answers?.length ?? 0, serverTime: new Date().toISOString() });
  }),

  http.post(`${A}/:id/complete`, ({ params }) => {
    const p = find(params.id);
    if (!p) return notFound();
    if (p.status === "ABANDONED") return finished();
    if (p.status === "IN_PROGRESS") complete(p, false);
    write();
    return ok(view(p), "Đã hoàn thành lượt luyện tập");
  }),

  http.post(`${A}/:id/abandon`, ({ params }) => {
    const p = find(params.id);
    if (!p) return notFound();
    if (p.status !== "IN_PROGRESS") return finished();
    p.status = "ABANDONED";
    p.completedAt = new Date().toISOString();
    write();
    return ok(view(p), "Đã hủy lượt luyện tập");
  }),

  http.get("/api/v1/wrong-book", ({ request }) => {
    const url = new URL(request.url);
    const subject = url.searchParams.get("subject");
    const nameOf = new Map<number, string>();
    const walk = (nodes: (typeof fx.trees)[string]) =>
      nodes.forEach((n) => {
        nameOf.set(n.id, n.name);
        walk(n.children);
      });
    Object.values(fx.trees).forEach(walk);
    const list: WrongBookEntry[] = getDb()
      .wrong.filter((w) => !w.mastered)
      .map((w) => ({ w, q: bankById.get(w.qid)! }))
      .filter(({ q }) => q && (!subject || q.subjectCode === subject))
      .sort((x, y) => y.w.lastWrongAt.localeCompare(x.w.lastWrongAt))
      .map(({ w, q }) => ({
        questionId: q.id,
        subjectCode: q.subjectCode,
        topicId: q.topicId,
        topicName: nameOf.get(q.topicId) ?? null,
        stemPreview: q.stem.length > 160 ? `${q.stem.slice(0, 160)}…` : q.stem,
        wrongCount: w.wrongCount,
        correctStreak: w.correctStreak,
        streakToMaster: 2,
        lastWrongAt: w.lastWrongAt,
      }));
    return ok(paginate(list, url, 20));
  }),
];

/** Cau da duyet (ngan hang gia) cua cac chuyen de va chuyen de con — cho "Tu kiem tra nhanh" cua bai hoc. */
export function mockApprovedQuestions(topicId: number) {
  const scope = descendants([topicId]);
  return BANK.filter((q) => scope.has(q.topicId)).map((q) => ({
    questionId: q.id,
    type: q.type,
    difficulty: q.difficulty,
    stem: q.stem,
    options: q.options ?? [],
    correctOption: q.correct ?? null,
    answerValue: q.answer ?? null,
  }));
}
