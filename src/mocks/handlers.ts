import { http, HttpResponse } from "msw";
import type { StudyProfile, UserProfile } from "@/features/account/types";

/**
 * Du lieu gia (bat bang NEXT_PUBLIC_API_MOCKING=enabled hoac `pnpm dev:mock`) — hinh dang khop backend that.
 *
 * Kich ban thu nhanh:
 * - Dang nhap: email co chu "chua" -> chua xac thuc email (1012); mat khau "sai" -> sai thong tin.
 * - Ma OTP dung: 123456.
 * - Lien ket dat lai mat khau: token "het-han" -> het hieu luc.
 * - Doi mat khau: mat khau hien tai "sai" -> bao sai.
 */
const ok = <T>(data: T, message = "Thao tác thành công") => HttpResponse.json({ code: 200, message, data });
const fail = (status: number, code: number, message: string) =>
  HttpResponse.json({ code, error: "Error", message }, { status });
const session = { accessToken: "mock-token", roles: ["USER"] };

let study: StudyProfile = {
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
};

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
    return ok(study);
  }),
  http.post("/api/v1/profile/onboarding/complete", () => {
    study = { ...study, onboardingStatus: "COMPLETED" };
    return ok(study);
  }),
  http.post("/api/v1/profile/onboarding/skip", () => {
    if (study.onboardingStatus === "PENDING") study = { ...study, onboardingStatus: "SKIPPED" };
    return ok(study);
  }),
];
