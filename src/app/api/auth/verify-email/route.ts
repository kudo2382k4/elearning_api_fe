import { callBackend, forwardError, readLoginData, setRefreshCookie } from "@/lib/server/backend";

/** Nhap dung ma OTP: backend xac thuc email va cap token -> cat refresh token vao cookie nhu dang nhap. */
export async function POST(request: Request) {
  const body = await request.json();
  const res = await callBackend("/api/v1/auth/verify-email", body);
  if (!res.ok) {
    return forwardError(res);
  }
  const data = await readLoginData(res);
  await setRefreshCookie(data.refreshToken);
  return Response.json({ accessToken: data.accessToken, roles: data.roles });
}
