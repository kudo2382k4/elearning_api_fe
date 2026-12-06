"use client";

import { apiPost } from "@/lib/api/client";
import { ApiError, type ApiErrorBody } from "@/lib/api/types";
import { useAuthStore } from "@/lib/auth/auth-store";
import type { LoginPayload, RegisterPayload, RegisterResult, Session, VerificationSent } from "../types";

/**
 * Goi route handler BFF cua Next (/api/auth/*): refresh token duoc dat vao cookie httpOnly
 * phia server, trinh duyet chi nhan access token + roles.
 */
async function postSession(path: string, body: unknown): Promise<Session> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 0, "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.");
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      res.status,
      err?.code ?? res.status,
      err?.message ?? "Đã có lỗi xảy ra. Vui lòng thử lại.",
    );
  }
  const session = (await res.json()) as Session;
  useAuthStore.getState().setSession(session.accessToken, session.roles);
  return session;
}

export const login = (payload: LoginPayload) =>
  postSession("/api/auth/login", { identifier: payload.identifier.trim(), password: payload.password });

/** Nhap dung OTP thi backend dang nhap luon -> luu phien nhu dang nhap. */
export const verifyEmail = (email: string, code: string) =>
  postSession("/api/auth/verify-email", { email: email.trim(), code });

export const register = (payload: RegisterPayload) =>
  apiPost<RegisterResult>("/api/v1/users", {
    fullName: payload.fullName.trim(),
    email: payload.email.trim(),
    password: payload.password,
  });

export const resendVerification = (email: string) =>
  apiPost<VerificationSent>("/api/v1/auth/resend-verification", { email: email.trim() });

export const forgotPassword = (email: string) =>
  apiPost<null>("/api/v1/auth/forgot-password", { email: email.trim() });

export const checkResetToken = (token: string) =>
  apiPost<null>("/api/v1/auth/reset-password/check", { token });

export const resetPassword = (token: string, newPassword: string) =>
  apiPost<null>("/api/v1/auth/reset-password", { token, newPassword });

export const changePassword = (oldPassword: string, newPassword: string) =>
  apiPost<null>("/api/v1/auth/change-password", { oldPassword, newPassword });
