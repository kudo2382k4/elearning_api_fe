import { callBackend, forwardError, readLoginData, setRefreshCookie } from "@/lib/server/backend";

/** Dang nhap: goi backend, cat refresh token vao cookie httpOnly, chi tra access token + roles cho trinh duyet. */
export async function POST(request: Request) {
  const body = await request.json();
  const res = await callBackend("/api/v1/auth/login", body);
  if (!res.ok) {
    return forwardError(res);
  }
  const data = await readLoginData(res);
  await setRefreshCookie(data.refreshToken);
  return Response.json({ accessToken: data.accessToken, roles: data.roles });
}
