import { callBackend, clearRefreshCookie, getRefreshCookie } from "@/lib/server/backend";

/** Dang xuat: thu hoi refresh token o backend (bo qua loi) va xoa cookie. */
export async function POST() {
  const refreshToken = await getRefreshCookie();
  if (refreshToken) {
    await callBackend("/api/v1/auth/logout", { refreshToken }).catch(() => undefined);
  }
  await clearRefreshCookie();
  return new Response(null, { status: 204 });
}
