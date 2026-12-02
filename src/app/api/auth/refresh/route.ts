import {
  callBackend,
  clearRefreshCookie,
  forwardError,
  getRefreshCookie,
  readLoginData,
  setRefreshCookie,
} from "@/lib/server/backend";

/** Lam moi access token bang refresh token trong cookie (goi khi tai trang va khi gap 401). */
export async function POST() {
  const refreshToken = await getRefreshCookie();
  if (!refreshToken) {
    return Response.json({ code: 401, message: "Chưa đăng nhập" }, { status: 401 });
  }
  const res = await callBackend("/api/v1/auth/refresh", { refreshToken });
  if (!res.ok) {
    await clearRefreshCookie();
    return forwardError(res);
  }
  const data = await readLoginData(res);
  await setRefreshCookie(data.refreshToken);
  return Response.json({ accessToken: data.accessToken, roles: data.roles });
}
