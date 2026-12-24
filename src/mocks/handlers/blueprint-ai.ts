import { http, HttpResponse } from "msw";
import type { BlueprintRequest, ExamSubjectCode } from "@/features/exam/types/admin";
import type {
  BlueprintDraft,
  BlueprintOptions,
  BlueprintWarning,
  ExamHeader,
  InventoryItem,
  UpdateBlueprintDraftRequest,
} from "@/features/blueprint-ai/types";
import { ADMIN_ID } from "../fixtures/admin";
import { mockSetBlueprintFixed, mockBlueprintFixedState } from "./admin";
import { budgetNumbers, mockAiDocuments } from "./aigen";

/**
 * Du lieu gia AI phan tich de thi -> ma tran nhap (/api/v1/admin/ai/blueprint-*), hinh dang khop backend.
 * Kich ban: tao -> "Dang phan tich" ~4s -> ban nhap san sang (31 cau, 3 phan, thieu cau 9, 1 cau tin cay thap,
 * 1 cau dang khac, phan 3 thieu thoi luong). Ma goi y co chu "LOI" -> phan tich loi (thu "Phan tich lai").
 * Xoa du lieu gia: localStorage.removeItem("mock:blueprint-ai-db").
 */
const ok = <T>(data: T, message = "Thao tác thành công", status = 200) =>
  HttpResponse.json({ code: status, message, data }, { status });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });

const A = "/api/v1/admin/ai";
const KEY = "mock:blueprint-ai-db";
const PROCESS_MS = 4000;
const SUBJECTS: ExamSubjectCode[] = [
  "MATH",
  "LITERATURE",
  "PHYSICS",
  "CHEMISTRY",
  "BIOLOGY",
  "HISTORY",
  "GEOGRAPHY",
  "ENGLISH",
];
const DIFFS = ["RECOGNITION", "COMPREHENSION", "APPLICATION", "HIGH_APPLICATION"] as const;

interface Row extends BlueprintDraft {
  readyAt: number;
  fails: boolean;
}

interface Db {
  seq: number;
  drafts: Row[];
  /** Mon da tach vao ngan hang theo ban nhap: ma mon -> thoi diem; cau "duoc duyet" sau APPROVE_MS (gia lap admin duyet). */
  splits?: Record<number, Record<string, number>>;
}

const APPROVE_MS = 5000;

let mem: Db | null = null;
function db(): Db {
  if (mem) return mem;
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) return (mem = JSON.parse(raw) as Db);
  } catch {
    // bo qua
  }
  return (mem = { seq: 0, drafts: [] });
}
const save = () => {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(db()));
  } catch {
    // bo qua
  }
};

function sampleItems(): InventoryItem[] {
  const qs: InventoryItem[] = [];
  const q = (n: number, partNo: number, subjectCode: ExamSubjectCode, extra: Partial<InventoryItem> = {}) =>
    qs.push({
      number: n,
      partNo,
      subjectCode,
      questionType: "MCQ_4",
      clusterKey: "",
      difficulty: "COMPREHENSION",
      confidence: 0.95,
      page: 1,
      evidence: `Câu ${n}. Nội dung câu hỏi số ${n}`,
      ...extra,
    });
  for (let n = 1; n <= 10; n++) {
    if (n === 9) continue;
    q(n, 1, "MATH", {
      questionType: n > 7 ? "FILL_IN" : "MCQ_4",
      difficulty: n % 2 ? "APPLICATION" : "COMPREHENSION",
      confidence: n === 4 ? 0.4 : 0.95,
      page: 1 + Math.floor(n / 4),
    });
  }
  for (let n = 11; n <= 16; n++) q(n, 2, "LITERATURE", { page: 4 });
  for (let c = 0; c < 2; c++)
    for (let k = 0; k < 3; k++) q(17 + c * 3 + k, 2, "LITERATURE", { clusterKey: `P2-C${c + 1}`, page: 5 });
  let n = 23;
  for (const s of ["PHYSICS", "CHEMISTRY", "BIOLOGY"] as ExamSubjectCode[])
    for (let k = 0; k < 3; k++) q(n++, 3, s, { difficulty: "APPLICATION", page: 6 });
  q(n, 3, "BIOLOGY", { questionType: "OTHER", page: 7 });
  return qs;
}

const sampleHeader = (): ExamHeader => ({
  examTitle: "ĐỀ THI THỬ ĐÁNH GIÁ NĂNG LỰC HSA – ĐỀ SỐ 1",
  totalQuestionsStated: 33,
  breakMinutes: 2,
  parts: [
    { partNo: 1, title: "TƯ DUY ĐỊNH LƯỢNG", durationMinutes: 75, statedQuestions: 10 },
    { partNo: 2, title: "TƯ DUY ĐỊNH TÍNH", durationMinutes: 60, statedQuestions: 12 },
    { partNo: 3, title: "KHOA HỌC", durationMinutes: 0, statedQuestions: 0 },
  ],
});

/** Ban rut gon cua BlueprintAggregator (backend) de giao dien chay khong can may chu. */
function aggregate(d: Row, header: ExamHeader, items: InventoryItem[], opt: BlueprintOptions) {
  const warnings: BlueprintWarning[] = [];
  const W = (
    level: BlueprintWarning["level"],
    code: string,
    message: string,
    partNo: number | null = null,
    numbers: number[] = [],
  ) => warnings.push({ level, code, message, partNo, numbers });
  const usable = items.filter((i) => i.questionType !== "OTHER");
  const other = items.filter((i) => i.questionType === "OTHER").map((i) => i.number);
  if (other.length)
    W(
      "WARNING",
      "TYPE_OTHER",
      `${other.length} câu không phải trắc nghiệm 4 phương án hay điền đáp án, không tính vào ma trận`,
      null,
      other,
    );
  if (!usable.length) W("ERROR", "EMPTY", "Không có câu nào dùng được để lập ma trận");
  const partsNo = [...new Set(items.map((i) => i.partNo))].sort();
  for (const p of partsNo) {
    const nums = items.filter((i) => i.partNo === p).map((i) => i.number);
    const set = new Set(nums);
    const missing: number[] = [];
    for (let n = Math.min(...nums); n <= Math.max(...nums); n++) if (!set.has(n)) missing.push(n);
    if (missing.length)
      W(
        "WARNING",
        "NUMBER_GAP",
        `Phần ${p} thiếu câu ${missing.join(", ")} (AI có thể đọc sót hoặc đề nhảy số)`,
        p,
        missing,
      );
    if (set.size < nums.length) W("ERROR", "NUMBER_DUPLICATE", `Phần ${p} có số câu bị trùng`, p);
  }
  if (header.totalQuestionsStated && header.totalQuestionsStated !== items.length)
    W(
      "WARNING",
      "TOTAL_MISMATCH",
      `Đề ghi ${header.totalQuestionsStated} câu, bảng kê có ${items.length} câu`,
    );
  const low = usable.filter((i) => i.confidence < 0.6).map((i) => i.number);
  if (low.length)
    W("WARNING", "LOW_CONFIDENCE", `${low.length} câu AI phân loại chưa chắc chắn, nên xem lại`, null, low);

  const parts: BlueprintRequest["parts"] = [];
  for (const p of [...new Set(usable.map((i) => i.partNo))].sort()) {
    const rows = usable.filter((i) => i.partNo === p);
    const hp = header.parts.find((x) => x.partNo === p);
    let duration = hp?.durationMinutes ?? 0;
    if (!duration) {
      duration = 60;
      W("WARNING", "DURATION_MISSING", `Phần ${p} chưa đọc được thời lượng, tạm để 60 phút`, p);
    }
    const singles = new Map<string, number>();
    const clusters = new Map<string, InventoryItem[]>();
    for (const r of rows) {
      if (r.clusterKey.trim()) clusters.set(r.clusterKey, [...(clusters.get(r.clusterKey) ?? []), r]);
      else {
        const key = [r.subjectCode, r.questionType, opt.ignoreDifficulty ? "" : (r.difficulty ?? "")].join(
          "|",
        );
        singles.set(key, (singles.get(key) ?? 0) + 1);
      }
    }
    const quotas: BlueprintRequest["parts"][number]["quotas"] = [...singles.entries()]
      .map(([k, quantity]) => {
        const [subjectCode, questionType, difficulty] = k.split("|");
        return {
          subjectCode: subjectCode as ExamSubjectCode,
          kind: "SINGLE" as const,
          questionType: questionType as "MCQ_4" | "FILL_IN",
          difficulty: (difficulty || null) as (typeof DIFFS)[number] | null,
          quantity,
          clusterSize: null,
        };
      })
      .sort(
        (a, b) =>
          SUBJECTS.indexOf(a.subjectCode) - SUBJECTS.indexOf(b.subjectCode) ||
          a.questionType.localeCompare(b.questionType) ||
          DIFFS.indexOf(a.difficulty ?? "RECOGNITION") - DIFFS.indexOf(b.difficulty ?? "RECOGNITION"),
      );
    const sizes = new Map<string, number>();
    for (const members of clusters.values()) {
      const key = `${members[0].subjectCode}|${members.length}`;
      if (opt.mergeClusters) sizes.set(key, (sizes.get(key) ?? 0) + 1);
      else
        quotas.push({
          subjectCode: members[0].subjectCode,
          kind: "CLUSTER",
          questionType: null,
          difficulty: null,
          quantity: 1,
          clusterSize: members.length,
        });
    }
    for (const [k, quantity] of sizes) {
      const [subjectCode, size] = k.split("|");
      quotas.push({
        subjectCode: subjectCode as ExamSubjectCode,
        kind: "CLUSTER",
        questionType: null,
        difficulty: null,
        quantity,
        clusterSize: Number(size),
      });
    }
    parts.push({ partNo: p, title: hp?.title || `PHẦN ${p}`, durationMinutes: duration, quotas });
  }
  if (parts.some((p) => p.partNo === 3)) {
    const sci = new Set(
      usable
        .filter(
          (i) =>
            i.partNo === 3 &&
            ["PHYSICS", "CHEMISTRY", "BIOLOGY", "HISTORY", "GEOGRAPHY"].includes(i.subjectCode),
        )
        .map((i) => i.subjectCode),
    );
    if (sci.size >= 3 && sci.size < 5)
      W(
        "INFO",
        "PART3_PARTIAL",
        `Đề có ${sci.size}/5 môn khoa học ở phần 3 (thường là đề của một tổ hợp); có thể bổ sung định mức các môn còn lại trong trình soạn`,
        3,
      );
  }
  const proposal: BlueprintRequest = {
    code: d.hintCode ?? `AI_DE_${d.id}`,
    name: d.hintName ?? (header.examTitle || `Ma trận từ đề ${d.documentTitle}`),
    description: `Tạo bằng AI từ đề “${d.documentTitle}” (bản nháp #${d.id}). Kiểm tra lại trước khi bật dùng.`,
    breakSeconds: header.breakMinutes * 60,
    isActive: false,
    parts,
  };
  return { proposal, warnings };
}

/** Den han thi chuyen PROCESSING -> READY / FAILED. */
function tick(d: Row): Row {
  if (d.status !== "PROCESSING" || Date.now() < d.readyAt) return d;
  if (d.fails) {
    Object.assign(d, {
      status: "FAILED",
      jobStatus: "FAILED",
      jobError: "Lỗi gọi AI: máy chủ AI quá tải (giả lập)",
    });
  } else {
    const header = sampleHeader();
    const items = sampleItems();
    const r = aggregate(d, header, items, d.options);
    Object.assign(d, {
      status: "READY",
      jobStatus: "DONE",
      header,
      items,
      proposal: r.proposal,
      warnings: r.warnings,
      canApply: !r.warnings.some((w) => w.level === "ERROR"),
      updatedAt: new Date().toISOString(),
    });
  }
  save();
  return d;
}

const view = (d: Row): BlueprintDraft => {
  const { readyAt: _r, fails: _f, ...rest } = tick(d);
  void _r;
  void _f;
  return { ...rest, canApply: rest.status === "READY" && !rest.warnings.some((w) => w.level === "ERROR") };
};

const find = (id: unknown) => db().drafts.find((d) => d.id === Number(id));

function estimate(documentId: number) {
  const doc = mockAiDocuments().find((x) => x.id === documentId);
  if (!doc) return null;
  const pages = doc.mimeType === "application/pdf" ? doc.pageCount : 1;
  const calls = Math.max(1, Math.ceil(pages / 40));
  const cost =
    Math.round((((pages * 3800 + 4000 * calls) * 2 + (pages * 600 + 3000 * calls) * 10) / 1e6) * 10_000) /
    10_000;
  const b = budgetNumbers();
  return { doc, pages, calls, cost, spent: b.spent, pending: b.pending };
}

export const blueprintAiHandlers = [
  http.post(`${A}/blueprint-jobs/estimate`, async ({ request }) => {
    const { documentId } = (await request.json()) as { documentId: number };
    const e = estimate(documentId);
    if (!e) return fail(404, 7001, "Không tìm thấy tài liệu");
    return ok({
      pages: e.pages,
      calls: e.calls,
      estimatedCostUsd: e.cost,
      spentUsd: e.spent,
      pendingUsd: e.pending,
      budgetUsd: 30,
      withinBudget: e.spent + e.pending + e.cost <= 30,
    });
  }),
  http.post(`${A}/blueprint-jobs`, async ({ request }) => {
    const body = (await request.json()) as { documentId: number; code?: string; name?: string };
    const e = estimate(body.documentId);
    if (!e) return fail(404, 7001, "Không tìm thấy tài liệu");
    const id = 900 + ++db().seq;
    const d: Row = {
      id,
      jobId: 5000 + id,
      jobStatus: "RUNNING",
      jobError: null,
      documentId: body.documentId,
      documentTitle: e.doc.title,
      status: "PROCESSING",
      hintCode: body.code || null,
      hintName: body.name || null,
      header: null,
      items: [],
      options: { ignoreDifficulty: false, mergeClusters: true },
      proposal: null,
      warnings: [],
      canApply: false,
      appliedBlueprintCode: null,
      createdBy: ADMIN_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      readyAt: Date.now() + PROCESS_MS,
      fails: (body.code ?? "").includes("LOI"),
    };
    db().drafts.unshift(d);
    save();
    return ok(view(d), "Đã xếp hàng yêu cầu phân tích đề", 201);
  }),
  http.get(`${A}/blueprint-drafts`, ({ request }) => {
    const all = new URL(request.url).searchParams.get("all") === "true";
    const rows = db()
      .drafts.map(view)
      .filter((d) => all || ["PROCESSING", "READY", "FAILED"].includes(d.status))
      .map((d) => ({
        id: d.id,
        jobId: d.jobId,
        jobStatus: d.jobStatus,
        status: d.status,
        documentTitle: d.documentTitle,
        name: d.proposal?.name ?? d.hintName,
        questionCount: d.items.length,
        partCount: d.proposal?.parts.length ?? 0,
        errorCount: d.warnings.filter((w) => w.level === "ERROR").length,
        appliedBlueprintCode: d.appliedBlueprintCode,
        createdAt: d.createdAt,
      }));
    return ok(rows);
  }),
  http.get(`${A}/blueprint-drafts/:id`, ({ params }) => {
    const d = find(params.id);
    return d ? ok(view(d)) : fail(404, 7020, "Không tìm thấy bản nháp ma trận");
  }),
  http.put(`${A}/blueprint-drafts/:id`, async ({ params, request }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    if (tick(d).status !== "READY")
      return fail(409, 7021, "Bản nháp ma trận chưa phân tích xong, đã được dùng hoặc đã bỏ");
    const body = (await request.json()) as UpdateBlueprintDraftRequest;
    const bad = body.items.find((i) => !SUBJECTS.includes(i.subjectCode));
    if (bad) return fail(400, 7022, `Câu ${bad.number}: mã môn không hợp lệ`);
    const header = body.header ?? d.header ?? sampleHeader();
    const items = [...body.items].sort((a, b) => a.partNo - b.partNo || a.number - b.number);
    const r = aggregate(d, header, items, body.options);
    Object.assign(d, {
      header,
      items,
      options: body.options,
      proposal: r.proposal,
      warnings: r.warnings,
      updatedAt: new Date().toISOString(),
    });
    save();
    return ok(view(d), "Đã tính lại ma trận");
  }),
  http.post(`${A}/blueprint-drafts/:id/applied`, async ({ params, request }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    if (tick(d).status !== "READY")
      return fail(409, 7021, "Bản nháp ma trận chưa phân tích xong, đã được dùng hoặc đã bỏ");
    const { blueprintCode } = (await request.json()) as { blueprintCode: string };
    Object.assign(d, {
      status: "APPLIED",
      appliedBlueprintCode: blueprintCode,
      updatedAt: new Date().toISOString(),
    });
    save();
    return ok(view(d), "Đã ghi nhận ma trận đã lưu");
  }),
  http.post(`${A}/blueprint-drafts/:id/discard`, ({ params }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    if (!["PROCESSING", "READY", "FAILED"].includes(tick(d).status))
      return fail(409, 7021, "Bản nháp ma trận chưa phân tích xong, đã được dùng hoặc đã bỏ");
    Object.assign(d, {
      status: "DISCARDED",
      jobStatus: d.status === "PROCESSING" ? "CANCELLED" : d.jobStatus,
      updatedAt: new Date().toISOString(),
    });
    save();
    return ok(view(d), "Đã bỏ bản nháp ma trận");
  }),
  http.post(`${A}/blueprint-drafts/:id/retry`, ({ params }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    if (tick(d).status !== "FAILED") return fail(409, 7021, "Chỉ chạy lại được bản nháp phân tích lỗi");
    Object.assign(d, {
      status: "PROCESSING",
      jobStatus: "RUNNING",
      jobError: null,
      jobId: (d.jobId ?? 0) + 1,
      readyAt: Date.now() + PROCESS_MS,
      fails: false,
    });
    save();
    return ok(view(d), "Đã xếp hàng phân tích lại");
  }),
  http.post(`${A}/blueprint-drafts/:id/split-to-bank`, async ({ params, request }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    const { groups } = (await request.json()) as {
      groups: { subjectCode: ExamSubjectCode; topicIds: number[]; grade: number }[];
    };
    let jobId = 7000 + d.id * 10;
    const jobs = groups.flatMap((g) => {
      const mine = d.items
        .filter((i) => i.subjectCode === g.subjectCode && i.questionType !== "OTHER")
        .sort((a, b) => a.page - b.page || a.number - b.number);
      const out = [];
      for (let k = 0; k < mine.length; k += 30) {
        const part = mine.slice(k, k + 30);
        out.push({
          jobId: jobId++,
          subjectCode: g.subjectCode,
          pageFrom: Math.min(...part.map((p) => p.page)),
          pageTo: Math.max(...part.map((p) => p.page)),
          questionCount: part.length,
        });
      }
      return out;
    });
    if (!jobs.length) return fail(400, 7022, "Bảng kê không có câu nào của môn đã chọn");
    const splits = (db().splits ??= {});
    const mine = (splits[d.id] ??= {});
    for (const g of groups) mine[g.subjectCode] = Date.now();
    save();
    return ok({ jobs }, "Đã tạo yêu cầu tách câu vào ngân hàng", 201);
  }),
  http.get(`${A}/blueprint-drafts/:id/fixed`, ({ params }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    return ok(fixedStatus(tick(d)));
  }),
  http.post(`${A}/blueprint-drafts/:id/fixed`, ({ params }) => {
    const d = find(params.id);
    if (!d) return fail(404, 7020, "Không tìm thấy bản nháp ma trận");
    if (tick(d).status !== "APPLIED" || !d.appliedBlueprintCode)
      return fail(409, 7021, "Hãy lưu bản nháp thành ma trận trước khi lắp đề cố định");
    const before = fixedStatus(d);
    if (before.missing.length)
      return fail(
        400,
        7022,
        `Còn ${before.missing.length} câu chưa vào ngân hàng: câu ${before.missing
          .slice(0, 8)
          .map((r) => r.number)
          .join(", ")}. Hãy tách và lưu các câu này trước`,
      );
    mockSetBlueprintFixed(d.appliedBlueprintCode, before.approved === before.total);
    return ok(fixedStatus(d), "Đã lắp đề cố định");
  }),
];

/** Tinh trang de co dinh gia lap: cau cua mon da tach = da vao ngan hang, duoc duyet sau APPROVE_MS. */
function fixedStatus(d: Row) {
  const split = db().splits?.[d.id] ?? {};
  const rows = d.items
    .filter((i) => i.questionType !== "OTHER")
    .sort((a, b) => a.partNo - b.partNo || a.number - b.number);
  const ref = (i: InventoryItem, linked: boolean) => ({
    partNo: i.partNo,
    number: i.number,
    subjectCode: i.subjectCode,
    questionId: linked ? 90_000 + d.id * 1000 + i.number : null,
  });
  const linked = rows.filter((i) => split[i.subjectCode] != null);
  const missing = rows.filter((i) => split[i.subjectCode] == null).map((i) => ref(i, false));
  const unapproved = linked
    .filter((i) => Date.now() - split[i.subjectCode] < APPROVE_MS)
    .map((i) => ref(i, true));
  const approved = linked.length - unapproved.length;
  const code = d.status === "APPLIED" ? d.appliedBlueprintCode : null;
  const state = code ? mockBlueprintFixedState(code) : null;
  const allGood = !missing.length && !unapproved.length;
  // de da lap: cap nhat san sang theo tinh trang duyet hien tai
  if (code && state?.fixed) mockSetBlueprintFixed(code, allGood);
  const problems: string[] = [];
  if (missing.length) problems.push(`${missing.length} câu chưa vào ngân hàng`);
  if (unapproved.length) problems.push(`${unapproved.length} câu chưa duyệt`);
  return {
    draftId: d.id,
    blueprintCode: code,
    total: rows.length,
    linked: linked.length,
    approved,
    missing,
    unapproved,
    fixed: !!state?.fixed,
    active: !!state?.active,
    ready: !!state?.fixed && allGood,
    problems: state?.fixed ? problems : [],
    canBuild: !!code && !missing.length && rows.length > 0,
  };
}
