import "server-only";
import { cookies } from "next/headers";

/**
 * Tien ich chi chay phia server cho route handler /api/auth/*.
 * Refresh token cua backend duoc cat trong cookie httpOnly -> JavaScript tren trinh duyet khong doc duoc.
 */
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";
export const REFRESH_COOKIE = "hsa_rt";
const REFRESH_MAX_AGE = 14 * 24 * 60 * 60; // khop refresh-token-expiration-seconds cua backend

interface LoginData {
  accessToken: string;
  refreshToken: string;
  roles: string[];
}

export async function callBackend(path: string, body: unknown) {
  return fetch(`${BACKEND_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}

export async function readLoginData(res: Response): Promise<LoginData> {
  const json = (await res.json()) as { data: LoginData };
  return json.data;
}

export async function setRefreshCookie(token: string) {
  (await cookies()).set(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: REFRESH_MAX_AGE,
  });
}

export async function getRefreshCookie() {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

export async function clearRefreshCookie() {
  (await cookies()).delete(REFRESH_COOKIE);
}

/** Chuyen nguyen loi cua backend ve trinh duyet (giu message tieng Viet). */
export async function forwardError(res: Response) {
  const text = await res.text();
  return new Response(text || JSON.stringify({ code: res.status, message: "Lỗi máy chủ" }), {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
