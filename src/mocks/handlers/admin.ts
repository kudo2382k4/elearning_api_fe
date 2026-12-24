import { http, HttpResponse } from "msw";
import type { LessonDetail, Material, Subject, TopicNode } from "@/features/content/types";
import type { BlueprintAdmin, BlueprintRequest } from "@/features/exam/types/admin";
import type {
  CreateQuestionRequest,
  OptionLabel,
  Passage,
  QuestionContent,
  QuestionDetail,
  QuestionStatus,
  QuestionSummary,
  UpdateQuestionRequest,
  VersionSummary,
} from "@/features/questionbank/types";
import { normalizeFillIn } from "@/lib/fillin/normalize";
import { ADMIN_ID, seedAdminDb, type AdminDb, type MockQuestion } from "../fixtures/admin";

/**
 * Du lieu gia khu quan tri (dat TRUOC handlers khu hoc sinh trong mang).
 * - Dang nhap bang email co chu "admin" -> phien ADMIN (luu localStorage, giu qua tai trang).
 * - Cau #103 la cau cua chinh admin dang cho duyet -> bam Duyet se gap loi 3010 (tu duyet).
 * - Ngu lieu #12 dang co cau -> xoa se gap 3012. Ma ma tran trung -> 5002.
 * - Xoa toan bo du lieu gia: localStorage.removeItem("mock:admin-db").
 */
const ok = <T>(data: T, message = "Thao tác thành công", status = 200) =>
  HttpResponse.json({ code: status, message, data }, { status });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });

const KEY = "mock:admin-db";
const ADMIN_FLAG = "mock:admin-session";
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
    if (v == null) globalThis.localStorage?.removeItem(k);
    else globalThis.localStorage?.setItem(k, JSON.stringify(v));
  } catch {
    // bo qua
  }
};

let db: AdminDb | null = null;
const getDb = (): AdminDb => (db ??= read<AdminDb>(KEY) ?? seedAdminDb());
const save = () => write(KEY, db);
const nextId = () => ++getDb().seq;
const now = () => new Date().toISOString();
const isAdminSession = () => read<boolean>(ADMIN_FLAG) === true;
const adminSession = { accessToken: "mock-admin-token", roles: ["ADMIN"] };

// ---- tien ich cay ----
function findTopic(
  id: number,
): { node: TopicNode; subject: Subject; parent: TopicNode | null; siblings: TopicNode[] } | null {
  const d = getDb();
  for (const subject of d.subjects) {
    const walk = (ns: TopicNode[], parent: TopicNode | null): ReturnType<typeof findTopic> => {
      for (const n of ns) {
        if (n.id === id) return { node: n, subject, parent, siblings: ns };
        const r = walk(n.children, n);
        if (r) return r;
      }
      return null;
    };
    const r = walk(d.trees[subject.code] ?? [], null);
    if (r) return r;
  }
  return null;
}
const descendants = (n: TopicNode): number[] => n.children.flatMap((c) => [c.id, ...descendants(c)]);

// ---- cau hoi ----
const current = (q: MockQuestion) => q.versions[q.versions.length - 1]!;
const toDetail = (q: MockQuestion): QuestionDetail => ({
  ...q.meta,
  currentVersion: current(q).versionNo,
  content: current(q),
});
const preview = (stem: string) => (stem.length > 150 ? `${stem.slice(0, 150)}…` : stem);
const toSummary = (q: MockQuestion): QuestionSummary => ({
  id: q.meta.id,
  questionType: q.meta.questionType,
  subjectId: q.meta.subjectId,
  primaryTopicId: q.meta.primaryTopicId,
  grade: q.meta.grade,
  difficulty: q.meta.difficulty,
  status: q.meta.status,
  source: q.meta.source,
  currentVersion: current(q).versionNo,
  passageId: q.meta.passageId,
  clusterOrder: q.meta.clusterOrder,
  stemPreview: preview(current(q).stem),
  updatedAt: q.meta.updatedAt,
});
const findQ = (id: number) => getDb().questions.find((q) => q.meta.id === id);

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

type ContentInput = Pick<
  CreateQuestionRequest,
  "stem" | "options" | "correctOption" | "answerValue" | "solution"
>;
type ValidContent = Pick<QuestionContent, "stem" | "options" | "correctOption" | "answerValue" | "solution">;

function validateContent(type: "MCQ_4" | "FILL_IN", b: ContentInput): ValidContent | Response {
  if (!b.stem?.trim()) return fail(400, 1001, "Đề bài không được để trống");
  if (type === "MCQ_4") {
    if (
      !b.options ||
      b.options.length !== 4 ||
      b.options.some((o) => !o?.trim()) ||
      !b.correctOption ||
      b.answerValue
    )
      return fail(
        400,
        3004,
        "Câu trắc nghiệm cần đúng 4 phương án A–D và một đáp án đúng; câu điền đáp án không có phương án",
      );
    return {
      stem: b.stem.trim(),
      options: b.options.map((content, i) => ({ label: "ABCD"[i] as OptionLabel, content: content.trim() })),
      correctOption: b.correctOption,
      answerValue: null,
      solution: b.solution?.trim() || null,
    };
  }
  if ((b.options && b.options.length) || b.correctOption)
    return fail(
      400,
      3004,
      "Câu trắc nghiệm cần đúng 4 phương án A–D và một đáp án đúng; câu điền đáp án không có phương án",
    );
  const norm = normalizeFillIn(b.answerValue);
  if (!norm)
    return fail(
      400,
      3005,
      "Đáp án câu điền phải là một số: số nguyên, số thập phân (0.5 hoặc 0,5) hoặc phân số (1/2)",
    );
  return {
    stem: b.stem.trim(),
    options: null,
    correctOption: null,
    answerValue: norm,
    solution: b.solution?.trim() || null,
  };
}

function resolveSubject(primary: number, secondary: number[] = []): number | Response {
  const p = findTopic(primary);
  if (!p) return fail(400, 3006, "Chuyên đề không tồn tại, không cùng môn hoặc bị trùng lặp");
  if (new Set(secondary).size !== secondary.length || secondary.includes(primary) || secondary.length > 5)
    return fail(400, 3006, "Chuyên đề không tồn tại, không cùng môn hoặc bị trùng lặp");
  for (const s of secondary) {
    const t = findTopic(s);
    if (!t || t.subject.id !== p.subject.id)
      return fail(400, 3006, "Chuyên đề không tồn tại, không cùng môn hoặc bị trùng lặp");
  }
  return p.subject.id;
}

const statusFail = () => fail(409, 3009, "Thao tác không hợp lệ với trạng thái hiện tại của câu hỏi");

function transition(id: number, allowed: QuestionStatus[], to: QuestionStatus) {
  const q = findQ(id);
  if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
  if (!allowed.includes(q.meta.status)) return statusFail();
  q.meta.status = to;
  q.meta.updatedAt = now();
  save();
  return ok(toDetail(q));
}

// ---- ma tran ----
function validateBlueprint(b: BlueprintRequest): Response | null {
  if (!/^[A-Z0-9_]{3,50}$/.test(b.code ?? ""))
    return fail(400, 1001, "Mã ma trận chỉ gồm chữ in hoa, số, dấu gạch dưới (3-50 ký tự)");
  if (!b.name?.trim()) return fail(400, 1001, "Tên ma trận không được để trống");
  if (!b.parts?.length) return fail(400, 1001, "Ma trận cần ít nhất một phần thi");
  const nos = b.parts.map((p) => p.partNo).sort((x, y) => x - y);
  if (nos.some((n, i) => n !== i + 1))
    return fail(
      400,
      5003,
      "Ma trận đề không hợp lệ: Các phần thi phải đánh số liên tục từ 1 và không trùng nhau",
    );
  for (const p of b.parts)
    for (const q of p.quotas) {
      if (q.kind === "CLUSTER" && (q.clusterSize == null || q.questionType != null || q.difficulty != null))
        return fail(
          400,
          5003,
          "Ma trận đề không hợp lệ: Định mức chùm cần số câu mỗi chùm và không lọc theo loại câu / mức độ",
        );
      if (q.kind === "SINGLE" && q.clusterSize != null)
        return fail(400, 5003, "Ma trận đề không hợp lệ: Định mức câu đơn không có số câu mỗi chùm");
    }
  return null;
}
const toBlueprint = (id: number, b: BlueprintRequest): BlueprintAdmin => ({
  id,
  code: b.code,
  name: b.name.trim(),
  description: b.description?.trim() || null,
  breakSeconds: b.breakSeconds,
  isActive: b.isActive,
  updatedAt: now(),
  parts: [...b.parts]
    .sort((x, y) => x.partNo - y.partNo)
    .map((p) => ({
      partNo: p.partNo,
      title: p.title.trim(),
      durationMinutes: p.durationMinutes,
      quotas: p.quotas.map((q) => ({
        subjectCode: q.subjectCode,
        kind: q.kind,
        questionType: q.kind === "SINGLE" ? (q.questionType ?? null) : null,
        difficulty: q.kind === "SINGLE" ? (q.difficulty ?? null) : null,
        quantity: q.quantity,
        clusterSize: q.kind === "CLUSTER" ? (q.clusterSize ?? null) : null,
        questionCount: q.kind === "CLUSTER" ? q.quantity * (q.clusterSize ?? 0) : q.quantity,
      })),
    })),
});

/**
 * Tao cau nhap nguon AI_GENERATED (dung boi mock module aigen khi cau dat / admin giu lai).
 * Tra ve id cau moi, hoac Response loi nhu API that (3004/3005/3006).
 */
export function mockCreateAiDraft(b: CreateQuestionRequest, requestedBy: number): number | Response {
  const subjectId = resolveSubject(b.primaryTopicId, []);
  if (subjectId instanceof Response) return subjectId;
  const content = validateContent(b.questionType, b);
  if (content instanceof Response) return content;
  const t = now();
  const q: MockQuestion = {
    meta: {
      id: nextId(),
      questionType: b.questionType,
      subjectId,
      primaryTopicId: b.primaryTopicId,
      secondaryTopicIds: [],
      grade: b.grade,
      difficulty: b.difficulty,
      status: "DRAFT",
      source: "AI_GENERATED",
      passageId: null,
      clusterOrder: null,
      createdBy: requestedBy,
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
      irt: { model: "NONE", a: null, b: null, c: null, sampleSize: null, calibratedAt: null },
      stats: { attemptCount: 0, correctCount: 0, avgTimeMs: null, flagCount: 0 },
      createdAt: t,
      updatedAt: t,
    },
    versions: [
      {
        ...content,
        versionNo: 1,
        changeType: "AI_GENERATED",
        changedBy: requestedBy,
        changeNote: null,
        createdAt: t,
      },
    ],
  };
  getDb().questions.push(q);
  save();
  return q.meta.id;
}

/** Ten chuyen de / mon cua chuyen de (mock aigen dung de kiem tra cung mon). */
export function mockTopicSubject(topicId: number): number | null {
  return findTopic(topicId)?.subject.id ?? null;
}

const A = "/api/v1/admin";

export const adminHandlers = [
  // ---- Phien ADMIN gia (khong khop thi de handler hoc sinh xu ly) ----
  http.post("/api/auth/login", async ({ request }) => {
    const body = (await request.clone().json()) as { identifier?: string; password?: string };
    if (body.password === "sai" || !body.identifier?.toLowerCase().includes("admin")) {
      write(ADMIN_FLAG, null);
      return undefined;
    }
    write(ADMIN_FLAG, true);
    return HttpResponse.json(adminSession);
  }),
  http.post("/api/auth/refresh", () => (isAdminSession() ? HttpResponse.json(adminSession) : undefined)),
  http.post("/api/auth/logout", () => {
    write(ADMIN_FLAG, null);
    return undefined;
  }),
  http.get("/api/v1/profile", () =>
    isAdminSession()
      ? ok({
          id: ADMIN_ID,
          email: "admin@hsa.test",
          fullName: "Trần Quản Trị",
          phoneNumber: null,
          avatarUrl: null,
          isActive: true,
          emailVerified: true,
          onboardingStatus: "SKIPPED",
          roles: ["ADMIN"],
        })
      : undefined,
  ),

  // ---- Kien thuc ----
  http.get(`${A}/subjects`, () => ok(getDb().subjects)),
  http.put(`${A}/subjects/:id`, async ({ params, request }) => {
    const s = getDb().subjects.find((x) => x.id === Number(params.id));
    if (!s) return fail(404, 2001, "Không tìm thấy môn học");
    const b = (await request.json()) as { name: string; displayOrder: number; isActive: boolean };
    if (!b.name?.trim()) return fail(400, 1001, "Tên môn học không được để trống");
    Object.assign(s, { name: b.name.trim(), displayOrder: b.displayOrder, isActive: b.isActive });
    save();
    return ok(s);
  }),
  http.get(`${A}/subjects/:code/topics`, ({ params }) => {
    const subject = getDb().subjects.find((x) => x.code === params.code);
    if (!subject) return fail(404, 2001, "Không tìm thấy môn học");
    return ok({ subject, topics: getDb().trees[subject.code] ?? [] });
  }),
  http.post(`${A}/topics`, async ({ request }) => {
    const b = (await request.json()) as {
      subjectId: number;
      parentId?: number | null;
      name: string;
      grade?: number | null;
      displayOrder?: number | null;
      examWeight?: number | null;
    };
    const d = getDb();
    const subject = d.subjects.find((s) => s.id === b.subjectId);
    if (!subject) return fail(404, 2001, "Không tìm thấy môn học");
    let siblings = (d.trees[subject.code] ??= []);
    let level = 1;
    if (b.parentId) {
      const p = findTopic(b.parentId);
      if (!p) return fail(404, 2002, "Không tìm thấy chuyên đề");
      if (p.subject.id !== subject.id) return fail(400, 2003, "Chuyên đề cha không thuộc môn học đã chọn");
      if (p.node.level >= 3) return fail(400, 2004, "Cây chuyên đề chỉ có tối đa 3 tầng");
      siblings = p.node.children;
      level = p.node.level + 1;
    }
    if (!b.name?.trim()) return fail(400, 1001, "Tên chuyên đề không được để trống");
    if (siblings.some((s) => s.name.trim().toLowerCase() === b.name.trim().toLowerCase()))
      return fail(400, 2005, "Tên chuyên đề đã tồn tại ở cùng cấp");
    const node: TopicNode = {
      id: nextId(),
      name: b.name.trim(),
      level,
      grade: b.grade ?? null,
      displayOrder: b.displayOrder ?? siblings.length + 1,
      examWeight: b.examWeight ?? null,
      isActive: true,
      children: [],
    };
    siblings.push(node);
    siblings.sort((x, y) => x.displayOrder - y.displayOrder);
    save();
    return ok(
      {
        ...node,
        subjectId: subject.id,
        subjectCode: subject.code,
        parentId: b.parentId ?? null,
        children: undefined,
      },
      "Tạo chuyên đề thành công",
      201,
    );
  }),
  http.put(`${A}/topics/:id`, async ({ params, request }) => {
    const t = findTopic(Number(params.id));
    if (!t) return fail(404, 2002, "Không tìm thấy chuyên đề");
    const b = (await request.json()) as {
      name: string;
      grade: number | null;
      displayOrder: number;
      examWeight: number | null;
      isActive: boolean;
    };
    if (!b.name?.trim()) return fail(400, 1001, "Tên chuyên đề không được để trống");
    if (
      t.siblings.some(
        (s) => s.id !== t.node.id && s.name.trim().toLowerCase() === b.name.trim().toLowerCase(),
      )
    )
      return fail(400, 2005, "Tên chuyên đề đã tồn tại ở cùng cấp");
    Object.assign(t.node, {
      name: b.name.trim(),
      grade: b.grade,
      displayOrder: b.displayOrder,
      examWeight: b.examWeight,
      isActive: b.isActive,
    });
    t.siblings.sort((x, y) => x.displayOrder - y.displayOrder);
    save();
    return ok({
      ...t.node,
      subjectId: t.subject.id,
      subjectCode: t.subject.code,
      parentId: t.parent?.id ?? null,
    });
  }),
  http.get(`${A}/topics/:id/lessons`, ({ params }) => {
    const id = Number(params.id);
    if (!findTopic(id)) return fail(404, 2002, "Không tìm thấy chuyên đề");
    return ok(
      Object.values(getDb().lessons)
        .filter((l) => l.topicId === id)
        .map((l) => ({
          id: l.id,
          topicId: l.topicId,
          title: l.title,
          summary: l.summary,
          displayOrder: l.displayOrder,
          isActive: l.isActive,
          templateVersion: l.templateVersion ?? null,
        })),
    );
  }),
  http.post(`${A}/lessons`, async ({ request }) => {
    const b = (await request.json()) as {
      topicId: number;
      title: string;
      summary?: string;
      displayOrder?: number;
    };
    const t = findTopic(b.topicId);
    if (!t) return fail(404, 2002, "Không tìm thấy chuyên đề");
    if (!b.title?.trim()) return fail(400, 1001, "Tiêu đề bài học không được để trống");
    const siblings = Object.values(getDb().lessons).filter((l) => l.topicId === b.topicId);
    const l: LessonDetail = {
      id: nextId(),
      topicId: b.topicId,
      topicName: t.node.name,
      title: b.title.trim(),
      summary: b.summary?.trim() || null,
      displayOrder: b.displayOrder ?? siblings.reduce((m, x) => Math.max(m, x.displayOrder), 0) + 1,
      isActive: true,
      materials: [],
    };
    getDb().lessons[l.id] = l;
    save();
    return ok(l, "Tạo bài học thành công", 201);
  }),
  http.get(`${A}/lessons/:id`, ({ params }) => {
    const l = getDb().lessons[Number(params.id)];
    return l
      ? ok({ ...l, materials: [...l.materials].sort((x, y) => x.displayOrder - y.displayOrder) })
      : fail(404, 2006, "Không tìm thấy bài học");
  }),
  http.put(`${A}/lessons/:id`, async ({ params, request }) => {
    const l = getDb().lessons[Number(params.id)];
    if (!l) return fail(404, 2006, "Không tìm thấy bài học");
    const b = (await request.json()) as {
      title: string;
      summary: string | null;
      displayOrder: number;
      isActive: boolean;
    };
    if (!b.title?.trim()) return fail(400, 1001, "Tiêu đề bài học không được để trống");
    Object.assign(l, {
      title: b.title.trim(),
      summary: b.summary?.trim() || null,
      displayOrder: b.displayOrder,
      isActive: b.isActive,
    });
    save();
    return ok(l);
  }),
  http.delete(`${A}/lessons/:id`, ({ params }) => {
    const id = Number(params.id);
    if (!getDb().lessons[id]) return fail(404, 2006, "Không tìm thấy bài học");
    delete getDb().lessons[id];
    save();
    return ok(null, "Xóa bài học thành công");
  }),
  http.post(`${A}/lessons/:id/materials`, async ({ params, request }) => {
    const l = getDb().lessons[Number(params.id)];
    if (!l) return fail(404, 2006, "Không tìm thấy bài học");
    const b = (await request.json()) as MaterialBody;
    const err = materialError(b);
    if (err) return err;
    const m: Material = {
      id: nextId(),
      type: b.type,
      title: b.title!.trim(),
      url: b.type === "TEXT" ? null : (b.url ?? null),
      body: b.type === "TEXT" ? (b.body ?? null) : null,
      displayOrder: b.displayOrder ?? l.materials.reduce((mx, x) => Math.max(mx, x.displayOrder), 0) + 1,
      sectionKey: b.sectionKey ?? null,
    };
    l.materials.push(m);
    save();
    return ok(m, "Thêm học liệu thành công", 201);
  }),
  http.put(`${A}/materials/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const l = Object.values(getDb().lessons).find((x) => x.materials.some((m) => m.id === id));
    const m = l?.materials.find((x) => x.id === id);
    if (!m) return fail(404, 2007, "Không tìm thấy học liệu");
    const b = (await request.json()) as MaterialBody;
    const err = materialError(b);
    if (err) return err;
    Object.assign(m, {
      type: b.type,
      title: b.title!.trim(),
      url: b.type === "TEXT" ? null : (b.url ?? null),
      body: b.type === "TEXT" ? (b.body ?? null) : null,
      displayOrder: b.displayOrder ?? m.displayOrder,
      sectionKey: b.sectionKey ?? m.sectionKey ?? null,
    });
    save();
    return ok(m);
  }),
  http.delete(`${A}/materials/:id`, ({ params }) => {
    const id = Number(params.id);
    const l = Object.values(getDb().lessons).find((x) => x.materials.some((m) => m.id === id));
    if (!l) return fail(404, 2007, "Không tìm thấy học liệu");
    l.materials = l.materials.filter((m) => m.id !== id);
    save();
    return ok(null);
  }),

  // ---- Ngan hang cau hoi ----
  http.get(`${A}/questions`, ({ request }) => {
    const url = new URL(request.url);
    const p = url.searchParams;
    const num = (k: string) => (p.get(k) ? Number(p.get(k)) : null);
    const topicId = num("topicId");
    let topicIds: number[] | null = null;
    if (topicId) {
      const t = findTopic(topicId);
      topicIds = t ? [topicId, ...descendants(t.node)] : [topicId];
    }
    const list = getDb()
      .questions.filter((q) => {
        const m = q.meta;
        if (p.get("status") && m.status !== p.get("status")) return false;
        if (num("subjectId") && m.subjectId !== num("subjectId")) return false;
        if (p.get("type") && m.questionType !== p.get("type")) return false;
        if (p.get("difficulty") && m.difficulty !== p.get("difficulty")) return false;
        if (num("grade") && m.grade !== num("grade")) return false;
        if (num("passageId") && m.passageId !== num("passageId")) return false;
        if (p.get("source") && m.source !== p.get("source")) return false;
        if (
          topicIds &&
          !topicIds.includes(m.primaryTopicId) &&
          !m.secondaryTopicIds.some((s) => topicIds!.includes(s))
        )
          return false;
        return true;
      })
      .sort((x, y) => y.meta.updatedAt.localeCompare(x.meta.updatedAt) || y.meta.id - x.meta.id)
      .map(toSummary);
    return ok(paginate(list, url));
  }),
  http.post(`${A}/questions`, async ({ request }) => {
    const b = (await request.json()) as CreateQuestionRequest;
    const subjectId = resolveSubject(b.primaryTopicId, b.secondaryTopicIds ?? []);
    if (subjectId instanceof Response) return subjectId;
    const content = validateContent(b.questionType, b);
    if (content instanceof Response) return content;
    let clusterOrder: number | null = null;
    if (b.passageId) {
      const passage = getDb().passages.find((x) => x.id === b.passageId);
      if (!passage) return fail(404, 3002, "Không tìm thấy ngữ liệu");
      if (passage.subjectId !== subjectId)
        return fail(400, 3007, "Ngữ liệu không cùng môn với chuyên đề của câu hỏi");
      const inCluster = getDb().questions.filter((q) => q.meta.passageId === b.passageId);
      if (b.clusterOrder && inCluster.some((q) => q.meta.clusterOrder === b.clusterOrder))
        return fail(400, 3008, "Thứ tự câu trong chùm đã được dùng");
      clusterOrder =
        b.clusterOrder ?? inCluster.reduce((m, q) => Math.max(m, q.meta.clusterOrder ?? 0), 0) + 1;
    }
    const t = now();
    const q: MockQuestion = {
      meta: {
        id: nextId(),
        questionType: b.questionType,
        subjectId,
        primaryTopicId: b.primaryTopicId,
        secondaryTopicIds: b.secondaryTopicIds ?? [],
        grade: b.grade,
        difficulty: b.difficulty,
        status: "DRAFT",
        source: "INTERNAL",
        passageId: b.passageId ?? null,
        clusterOrder,
        createdBy: ADMIN_ID,
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: null,
        irt: { model: "NONE", a: null, b: null, c: null, sampleSize: null, calibratedAt: null },
        stats: { attemptCount: 0, correctCount: 0, avgTimeMs: null, flagCount: 0 },
        createdAt: t,
        updatedAt: t,
      },
      versions: [
        {
          ...content,
          versionNo: 1,
          changeType: "HUMAN_CREATED",
          changedBy: ADMIN_ID,
          changeNote: null,
          createdAt: t,
        },
      ],
    };
    getDb().questions.push(q);
    save();
    return ok(toDetail(q), "Tạo câu hỏi thành công", 201);
  }),
  http.get(`${A}/questions/:id`, ({ params }) => {
    const q = findQ(Number(params.id));
    return q ? ok(toDetail(q)) : fail(404, 3001, "Không tìm thấy câu hỏi");
  }),
  http.put(`${A}/questions/:id`, async ({ params, request }) => {
    const q = findQ(Number(params.id));
    if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
    if (!["DRAFT", "REJECTED", "APPROVED"].includes(q.meta.status)) return statusFail();
    const b = (await request.json()) as UpdateQuestionRequest;
    const subjectId = resolveSubject(b.primaryTopicId, b.secondaryTopicIds ?? []);
    if (subjectId instanceof Response) return subjectId;
    const content = validateContent(q.meta.questionType, b);
    if (content instanceof Response) return content;
    if (q.meta.passageId) {
      const passage = getDb().passages.find((x) => x.id === q.meta.passageId);
      if (passage && passage.subjectId !== subjectId)
        return fail(400, 3007, "Ngữ liệu không cùng môn với chuyên đề của câu hỏi");
      if (b.clusterOrder != null && b.clusterOrder !== q.meta.clusterOrder) {
        if (
          getDb().questions.some(
            (x) => x.meta.passageId === q.meta.passageId && x.meta.clusterOrder === b.clusterOrder,
          )
        )
          return fail(400, 3008, "Thứ tự câu trong chùm đã được dùng");
        q.meta.clusterOrder = b.clusterOrder;
      }
    }
    Object.assign(q.meta, {
      subjectId,
      primaryTopicId: b.primaryTopicId,
      secondaryTopicIds: b.secondaryTopicIds ?? [],
      grade: b.grade,
      difficulty: b.difficulty,
      updatedAt: now(),
    });
    const cur = current(q);
    const differs =
      JSON.stringify([cur.stem, cur.options, cur.correctOption, cur.answerValue, cur.solution]) !==
      JSON.stringify([
        content.stem,
        content.options,
        content.correctOption,
        content.answerValue,
        content.solution,
      ]);
    const note = b.changeNote?.trim() || null;
    if (q.meta.status === "APPROVED") {
      if (differs) {
        const answerChanged =
          cur.correctOption !== content.correctOption || cur.answerValue !== content.answerValue;
        q.versions.push({
          ...content,
          versionNo: cur.versionNo + 1,
          changeType: answerChanged ? "ANSWER_FIXED" : "HUMAN_EDITED",
          changedBy: ADMIN_ID,
          changeNote: note,
          createdAt: now(),
        });
      }
    } else {
      Object.assign(cur, content, { changedBy: ADMIN_ID, changeNote: note ?? cur.changeNote });
      if (q.meta.status === "REJECTED") q.meta.status = "DRAFT";
    }
    save();
    return ok(toDetail(q), "Cập nhật câu hỏi thành công");
  }),
  http.delete(`${A}/questions/:id`, ({ params }) => {
    const q = findQ(Number(params.id));
    if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
    if (!["DRAFT", "REJECTED"].includes(q.meta.status)) return statusFail();
    getDb().questions = getDb().questions.filter((x) => x !== q);
    save();
    return ok(null, "Xóa câu hỏi thành công");
  }),
  http.get(`${A}/questions/:id/versions`, ({ params }) => {
    const q = findQ(Number(params.id));
    if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
    const cur = current(q).versionNo;
    return ok<VersionSummary[]>(
      [...q.versions].reverse().map((v) => ({
        versionNo: v.versionNo,
        changeType: v.changeType,
        changedBy: v.changedBy,
        changeNote: v.changeNote,
        current: v.versionNo === cur,
        createdAt: v.createdAt,
      })),
    );
  }),
  http.get(`${A}/questions/:id/versions/:no`, ({ params }) => {
    const q = findQ(Number(params.id));
    if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
    const v = q.versions.find((x) => x.versionNo === Number(params.no));
    return v ? ok(v) : fail(404, 3003, "Không tìm thấy phiên bản câu hỏi");
  }),
  http.post(`${A}/questions/:id/submit-review`, ({ params }) =>
    transition(Number(params.id), ["DRAFT", "REJECTED"], "IN_REVIEW"),
  ),
  http.post(`${A}/questions/:id/withdraw`, ({ params }) =>
    transition(Number(params.id), ["IN_REVIEW"], "DRAFT"),
  ),
  http.post(`${A}/questions/:id/retire`, ({ params }) =>
    transition(Number(params.id), ["APPROVED"], "RETIRED"),
  ),
  http.post(`${A}/questions/:id/review`, async ({ params, request }) => {
    const q = findQ(Number(params.id));
    if (!q) return fail(404, 3001, "Không tìm thấy câu hỏi");
    if (q.meta.status !== "IN_REVIEW") return statusFail();
    if (q.meta.createdBy === ADMIN_ID)
      return fail(403, 3010, "Không được tự duyệt câu hỏi do chính mình soạn");
    const b = (await request.json()) as { decision: "APPROVE" | "REJECT"; note?: string | null };
    if (b.decision === "REJECT" && !b.note?.trim())
      return fail(400, 3011, "Cần ghi lý do khi từ chối câu hỏi");
    Object.assign(q.meta, {
      status: b.decision === "APPROVE" ? "APPROVED" : "REJECTED",
      reviewedBy: ADMIN_ID,
      reviewedAt: now(),
      reviewNote: b.note?.trim() || null,
      updatedAt: now(),
    });
    save();
    return ok(toDetail(q));
  }),

  // ---- Ngu lieu ----
  http.get(`${A}/passages`, ({ request }) => {
    const url = new URL(request.url);
    const subjectId = url.searchParams.get("subjectId");
    const list = getDb()
      .passages.filter((p) => !subjectId || p.subjectId === Number(subjectId))
      .sort((x, y) => y.updatedAt.localeCompare(x.updatedAt) || y.id - x.id)
      .map((p) => ({ ...p, questions: null }));
    return ok(paginate(list, url));
  }),
  http.post(`${A}/passages`, async ({ request }) => {
    const b = (await request.json()) as { subjectId: number; title?: string | null; content: string };
    if (!b.content?.trim()) return fail(400, 1001, "Nội dung ngữ liệu không được để trống");
    if (!getDb().subjects.some((s) => s.id === b.subjectId)) return fail(404, 2001, "Không tìm thấy môn học");
    const t = now();
    const p = {
      id: nextId(),
      subjectId: b.subjectId,
      title: b.title?.trim() || null,
      content: b.content,
      createdAt: t,
      updatedAt: t,
    };
    getDb().passages.push(p);
    save();
    return ok<Passage>({ ...p, questions: [] }, "Tạo ngữ liệu thành công", 201);
  }),
  http.get(`${A}/passages/:id`, ({ params }) => {
    const id = Number(params.id);
    const p = getDb().passages.find((x) => x.id === id);
    if (!p) return fail(404, 3002, "Không tìm thấy ngữ liệu");
    const questions = getDb()
      .questions.filter((q) => q.meta.passageId === id)
      .sort((x, y) => (x.meta.clusterOrder ?? 0) - (y.meta.clusterOrder ?? 0))
      .map(toSummary);
    return ok<Passage>({ ...p, questions });
  }),
  http.put(`${A}/passages/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const p = getDb().passages.find((x) => x.id === id);
    if (!p) return fail(404, 3002, "Không tìm thấy ngữ liệu");
    const b = (await request.json()) as { subjectId: number; title?: string | null; content: string };
    if (!b.content?.trim()) return fail(400, 1001, "Nội dung ngữ liệu không được để trống");
    const questions = getDb().questions.filter((q) => q.meta.passageId === id);
    if (b.subjectId !== p.subjectId && questions.length)
      return fail(400, 3007, "Ngữ liệu không cùng môn với chuyên đề của câu hỏi");
    Object.assign(p, {
      subjectId: b.subjectId,
      title: b.title?.trim() || null,
      content: b.content,
      updatedAt: now(),
    });
    save();
    return ok<Passage>({
      ...p,
      questions: questions
        .sort((x, y) => (x.meta.clusterOrder ?? 0) - (y.meta.clusterOrder ?? 0))
        .map(toSummary),
    });
  }),
  http.delete(`${A}/passages/:id`, ({ params }) => {
    const id = Number(params.id);
    if (!getDb().passages.some((x) => x.id === id)) return fail(404, 3002, "Không tìm thấy ngữ liệu");
    if (getDb().questions.some((q) => q.meta.passageId === id))
      return fail(409, 3012, "Ngữ liệu đang có câu hỏi, không thể xóa");
    getDb().passages = getDb().passages.filter((x) => x.id !== id);
    save();
    return ok(null);
  }),

  // ---- Ma tran de ----
  http.get(`${A}/exam-blueprints`, () => ok(getDb().blueprints)),
  http.get(`${A}/exam-blueprints/:id`, ({ params }) => {
    const b = getDb().blueprints.find((x) => x.id === Number(params.id));
    return b ? ok(b) : fail(404, 5001, "Không tìm thấy ma trận đề thi");
  }),
  http.post(`${A}/exam-blueprints`, async ({ request }) => {
    const b = (await request.json()) as BlueprintRequest;
    const err = validateBlueprint(b);
    if (err) return err;
    if (getDb().blueprints.some((x) => x.code === b.code)) return fail(400, 5002, "Mã ma trận đề đã tồn tại");
    const created = toBlueprint(nextId(), b);
    getDb().blueprints.push(created);
    save();
    return ok(created, "Tạo ma trận thành công", 201);
  }),
  http.put(`${A}/exam-blueprints/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const idx = getDb().blueprints.findIndex((x) => x.id === id);
    if (idx < 0) return fail(404, 5001, "Không tìm thấy ma trận đề thi");
    const b = (await request.json()) as BlueprintRequest;
    const err = validateBlueprint(b);
    if (err) return err;
    if (getDb().blueprints.some((x) => x.code === b.code && x.id !== id))
      return fail(400, 5002, "Mã ma trận đề đã tồn tại");
    const prev = getDb().blueprints[idx] as BlueprintAdmin & { fixedReady?: boolean };
    if (prev.fixed && b.isActive && !prev.fixedReady)
      return fail(409, 5014, "Chưa bật được đề cố định: còn câu chưa duyệt hoặc chưa đủ câu");
    getDb().blueprints[idx] = Object.assign(toBlueprint(id, b), {
      fixed: !!prev.fixed,
      fixedReady: prev.fixedReady,
    });
    save();
    return ok(getDb().blueprints[idx]);
  }),
];

type MaterialBody = Omit<Material, "id" | "displayOrder"> & { displayOrder?: number | null };

function materialError(b: MaterialBody) {
  if (!b.title?.trim()) return fail(400, 1001, "Tiêu đề học liệu không được để trống");
  if (b.url && !/^https?:\/\/\S+$/.test(b.url))
    return fail(400, 1001, "Đường dẫn phải bắt đầu bằng http:// hoặc https://");
  if (b.type === "TEXT" ? !b.body?.trim() : !b.url?.trim())
    return fail(400, 2008, "Học liệu dạng TEXT cần có nội dung, dạng VIDEO/PDF/LINK cần có đường dẫn");
  return null;
}

// ---- dung chung voi handlers/lesson-ai.ts (soan bai bang AI ghi thang vao bai hoc) ----
/** De co dinh (mock): danh dau ma tran + ghi nhan da san sang (du cau, da duyet) de chan bat khi chua san sang. */
export function mockSetBlueprintFixed(code: string, ready: boolean) {
  const b = getDb().blueprints.find((x) => x.code === code) as
    (BlueprintAdmin & { fixedReady?: boolean }) | undefined;
  if (!b) return;
  b.fixed = true;
  b.fixedReady = ready;
  if (!ready) b.isActive = false;
  save();
}
export function mockBlueprintFixedState(code: string) {
  const b = getDb().blueprints.find((x) => x.code === code);
  return b ? { fixed: !!b.fixed, active: b.isActive } : null;
}
export const mockAdminLessons = () => getDb().lessons;
export const mockAdminSave = () => save();
export const mockAdminNextId = () => nextId();
export const mockAdminSubjects = () => getDb().subjects;
export function mockTopicInfo(id: number) {
  const t = findTopic(id);
  if (!t) return null;
  const path: TopicNode[] = [];
  const walk = (ns: TopicNode[], trail: TopicNode[]): boolean => {
    for (const n of ns) {
      if (n.id === id) {
        path.push(...trail, n);
        return true;
      }
      if (walk(n.children, [...trail, n])) return true;
    }
    return false;
  };
  walk(getDb().trees[t.subject.code] ?? [], []);
  return { node: t.node, subject: t.subject, path };
}
