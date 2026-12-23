import { http, HttpResponse } from "msw";
import type { StudyProfile, UserProfile } from "@/features/account/types";
import * as fx from "./fixtures/student";
import { adminHandlers } from "./handlers/admin";
import { aigenHandlers } from "./handlers/aigen";
import { blueprintAiHandlers } from "./handlers/blueprint-ai";
import { lessonAiHandlers } from "./handlers/lesson-ai";
import { mockAdminLessons } from "./handlers/admin";
import { practiceHandlers } from "./handlers/practice";

/**
 * Du lieu gia (bat bang NEXT_PUBLIC_API_MOCKING=enabled hoac `pnpm dev:mock`) — hinh dang khop backend that.
 *
 * Kich ban thu nhanh:
 * - Dang nhap: email co chu "chua" -> chua xac thuc email (1012); mat khau "sai" -> sai thong tin.
 * - Ma OTP dung: 123456.
 * - Lien ket dat lai mat khau: token "het-han" -> het hieu luc.
 * - Doi mat khau: mat khau hien tai "sai" -> bao sai.
 * - Khu hoc sinh: co san bai thi do (#109, Phan 2) de hien dai cam; huy bai o trang phong thi tam.
 */
const ok = <T>(data: T, message = "Thao tác thành công") => HttpResponse.json({ code: 200, message, data });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });
const session = { accessToken: "mock-token", roles: ["USER"] };

/** Giu trang thai gia qua cac lan tai trang (localStorage; khong co khi chay test Node). */
const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = globalThis.localStorage?.getItem(`mock:${key}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      globalThis.localStorage?.setItem(`mock:${key}`, JSON.stringify(value));
    } catch {
      // bo qua
    }
  },
};

let currentAttempt: number | null = store.get<number | null>("currentAttempt", 109);
let currentPartNo: number = store.get<number>("currentPartNo", 2);
let currentPartPending: boolean = store.get<boolean>("currentPartPending", false);

let study: StudyProfile = store.get<StudyProfile>("study", {
  fullName: "Nguyễn Văn Minh",
  birthYear: null,
  school: null,
  province: null,
  expectedExamDate: null,
  part3Track: null,
  scienceSubjects: [],
  targetTotal: null,
  targetMath: null,
  targetLiterature: null,
  targetPart3: null,
  weeklyStudyHours: null,
  onboardingStatus: "PENDING",
});

const profile = (): UserProfile => ({
  id: 1,
  email: "minh@example.com",
  fullName: study.fullName,
  phoneNumber: null,
  avatarUrl: null,
  isActive: true,
  emailVerified: true,
  onboardingStatus: study.onboardingStatus,
  roles: ["USER"],
});

export const handlers = [
  ...blueprintAiHandlers, // AI phan tich de thi -> ma tran nhap
  ...lessonAiHandlers, // AI soan / chuan hoa bai hoc (dat truoc aigen: chung /jobs/{id}/cancel|retry)
  ...aigenHandlers, // AI sinh cau hoi (khu quan tri)
  ...practiceHandlers, // luyen tap + so cau sai (khu hoc sinh)
  ...adminHandlers, // khu quan tri (dang nhap email co chu "admin")
  // ---- BFF (route handler Next) ----
  http.post("/api/auth/refresh", () => HttpResponse.json(session)),
  http.post("/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
  http.post("/api/auth/login", async ({ request }) => {
    const body = (await request.json()) as { identifier: string; password: string };
    if (body.password === "sai") return fail(401, 1005, "Email/số điện thoại hoặc mật khẩu không chính xác");
    if (body.identifier.includes("chua"))
      return fail(403, 1012, "Email chưa được xác thực. Vui lòng nhập mã đã gửi tới email của bạn");
    return HttpResponse.json(session);
  }),
  http.post("/api/auth/verify-email", async ({ request }) => {
    const body = (await request.json()) as { code: string };
    if (body.code !== "123456") return fail(400, 1013, "Mã xác thực không đúng. Bạn còn 4 lần thử");
    return HttpResponse.json(session);
  }),

  // ---- Backend /api/v1/auth ----
  http.post("/api/v1/users", async ({ request }) => {
    const body = (await request.json()) as { email: string; fullName: string };
    if (body.email.startsWith("trung")) return fail(400, 1004, "Người dùng đã tồn tại trong hệ thống");
    return ok(
      { id: 2, email: body.email, fullName: body.fullName, emailVerified: false },
      "Tạo tài khoản thành công",
    );
  }),
  http.post("/api/v1/auth/resend-verification", async ({ request }) => {
    const body = (await request.json()) as { email: string };
    return ok({
      maskedEmail: `${body.email.slice(0, 2)}****${body.email.slice(body.email.indexOf("@"))}`,
      retryAfterSeconds: 60,
    });
  }),
  http.post("/api/v1/auth/forgot-password", () => ok(null)),
  http.post("/api/v1/auth/reset-password/check", async ({ request }) => {
    const body = (await request.json()) as { token: string };
    if (body.token === "het-han")
      return fail(400, 1018, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn");
    return ok(null);
  }),
  http.post("/api/v1/auth/reset-password", () => ok(null)),
  http.post("/api/v1/auth/change-password", async ({ request }) => {
    const body = (await request.json()) as { oldPassword: string };
    if (body.oldPassword === "sai") return fail(400, 1009, "Mật khẩu cũ không chính xác");
    return ok(null);
  }),

  // ---- Ho so ----
  http.get("/api/v1/profile", () => ok(profile())),
  http.get("/api/v1/profile/study", () => ok(study)),
  http.patch("/api/v1/profile/study", async ({ request }) => {
    const body = (await request.json()) as Partial<StudyProfile>;
    study = { ...study, ...Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)) };
    if (study.part3Track === "ENGLISH") study.scienceSubjects = [];
    store.set("study", study);
    return ok(study);
  }),
  http.post("/api/v1/profile/onboarding/complete", () => {
    study = { ...study, onboardingStatus: "COMPLETED" };
    store.set("study", study);
    return ok(study);
  }),
  http.post("/api/v1/profile/onboarding/skip", () => {
    if (study.onboardingStatus === "PENDING") study = { ...study, onboardingStatus: "SKIPPED" };
    store.set("study", study);
    return ok(study);
  }),

  // ---- Kien thuc ----
  http.get("/api/v1/subjects", () => ok(fx.subjects)),
  http.get("/api/v1/subjects/:code/topics", ({ params }) => {
    const subject = fx.subjects.find((x) => x.code === params.code);
    if (!subject) return fail(404, 2001, "Không tìm thấy môn học");
    return ok({ subject, topics: fx.trees[subject.code] ?? [] });
  }),
  // bai hoc: dung chung du lieu khu quan tri (bai admin sua / AI xuat ban hien ngay voi hoc sinh)
  http.get("/api/v1/topics/:id/lessons", ({ params }) => {
    const id = Number(params.id);
    const fromAdmin = Object.values(mockAdminLessons()).filter((l) => l.topicId === id && l.isActive);
    if (!fromAdmin.length) return ok(fx.lessonsByTopic[id] ?? []);
    return ok(
      fromAdmin
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(({ id: lid, topicId, title, summary, displayOrder, isActive, templateVersion }) => ({
          id: lid,
          topicId,
          title,
          summary,
          displayOrder,
          isActive,
          templateVersion: templateVersion ?? null,
        })),
    );
  }),
  http.get("/api/v1/lessons/:id", ({ params }) => {
    const admin = mockAdminLessons()[Number(params.id)];
    const l = admin?.isActive ? admin : fx.lessons[Number(params.id)];
    return l
      ? ok({ ...l, materials: [...l.materials].sort((a, b) => a.displayOrder - b.displayOrder) })
      : fail(404, 2006, "Không tìm thấy bài học");
  }),

  // ---- Hoc tap ----
  http.get("/api/v1/learning/overview", () => ok(fx.overview)),
  http.get("/api/v1/learning/recommendations", () => ok(fx.recommendations)),
  http.get("/api/v1/learning/abilities", ({ request }) => {
    const subject = new URL(request.url).searchParams.get("subject");
    return ok(subject ? fx.abilities.filter((a) => a.subjectCode === subject) : fx.abilities);
  }),
  http.get("/api/v1/learning/breakdown", ({ request }) =>
    ok(fx.breakdown(Number(new URL(request.url).searchParams.get("days") ?? 30))),
  ),

  // ---- Thi thu ----
  http.get("/api/v1/exam-blueprints", () => ok(fx.blueprints)),
  http.get("/api/v1/exams/current", () =>
    currentAttempt
      ? ok(fx.examState(currentAttempt, true, currentPartNo, currentPartPending))
      : fail(404, 5005, "Bạn không có bài thi nào đang làm"),
  ),
  http.post("/api/v1/exams", () => {
    if (currentAttempt) return fail(409, 5004, "Bạn đang có một bài thi chưa hoàn thành");
    currentAttempt = 110;
    currentPartNo = 1;
    currentPartPending = true;
    store.set("currentAttempt", currentAttempt);
    store.set("currentPartNo", currentPartNo);
    store.set("currentPartPending", currentPartPending);
    return ok(
      fx.examState(currentAttempt, true, currentPartNo, currentPartPending),
      "Tạo bài thi thành công",
    );
  }),
  http.post("/api/v1/exams/:id/parts/:partNo/start", ({ params }) => {
    currentPartNo = Number(params.partNo) || currentPartNo;
    currentPartPending = false;
    store.set("currentPartNo", currentPartNo);
    store.set("currentPartPending", currentPartPending);
    return ok(
      fx.examState(Number(params.id), true, currentPartNo, false),
      `Bắt đầu phần thi ${currentPartNo}`,
    );
  }),
  http.put("/api/v1/exams/:id/answers", async ({ request }) => {
    const body = (await request.json()) as { answers?: unknown[] };
    return ok({
      saved: body.answers?.length ?? 0,
      deadline: new Date(Date.now() + 60 * 60_000).toISOString(),
      serverTime: new Date().toISOString(),
    });
  }),
  http.post("/api/v1/exams/:id/parts/:partNo/submit", ({ params }) => {
    const partNo = Number(params.partNo) || currentPartNo;
    if (partNo >= 3) {
      currentAttempt = null;
      currentPartNo = 1;
      currentPartPending = false;
      store.set("currentAttempt", null);
      store.set("currentPartNo", 1);
      store.set("currentPartPending", false);
      return ok(fx.examState(Number(params.id), false, 3, false), `Đã kết thúc phần thi ${partNo}`);
    }
    currentPartNo = partNo + 1;
    currentPartPending = true;
    store.set("currentPartNo", currentPartNo);
    store.set("currentPartPending", currentPartPending);
    return ok(fx.examState(Number(params.id), true, currentPartNo, true), `Đã kết thúc phần thi ${partNo}`);
  }),
  http.post("/api/v1/exams/:id/abandon", () => {
    currentAttempt = null;
    currentPartNo = 1;
    currentPartPending = false;
    store.set("currentAttempt", null);
    store.set("currentPartNo", 1);
    store.set("currentPartPending", false);
    return ok(null, "Đã hủy bài thi");
  }),
  http.get("/api/v1/exams", ({ request }) => {
    const q = new URL(request.url).searchParams;
    const page = Number(q.get("page") ?? 1);
    const size = Number(q.get("size") ?? 10);
    const all = currentAttempt
      ? [
          {
            ...fx.history[0],
            attemptId: currentAttempt,
            blueprintName: "Đề HSA Toàn phần 2026 - Số 08",
            status: "IN_PROGRESS" as const,
            startedAt: new Date(Date.now() - 41 * 60_000).toISOString(),
            finishedAt: null,
            totalCorrect: null,
            score: null,
          },
          ...fx.history,
        ]
      : fx.history;
    return ok({
      items: all.slice((page - 1) * size, page * size),
      page,
      size,
      totalElements: all.length,
      totalPages: Math.max(1, Math.ceil(all.length / size)),
    });
  }),
  http.get("/api/v1/exams/:id/result", ({ params }) =>
    Number(params.id) === currentAttempt
      ? fail(409, 5013, "Bài thi chưa hoàn thành")
      : ok(fx.result(Number(params.id))),
  ),
  http.get("/api/v1/exams/:id/review", () => ok(fx.review)),
  http.get("/api/v1/exams/:id", ({ params }) =>
    ok(
      fx.examState(
        Number(params.id),
        Number(params.id) === currentAttempt,
        currentPartNo,
        currentPartPending,
      ),
    ),
  ),
];
