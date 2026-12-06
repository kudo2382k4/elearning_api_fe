"use client";

import { useAuthStore } from "./auth-store";

/** Phien dang nhap tra ve tu route handler /api/auth/* (refresh token nam trong cookie httpOnly). */
export interface SessionPayload {
  accessToken: string;
  roles: string[];
}

let refreshing: Promise<string | null> | null = null;

/**
 * Lam moi access token bang cookie httpOnly. Nhieu request cung luc nhan 401 chi goi refresh MOT lan
 * (cac request con lai cho chung promise).
 */
export function refreshSession(): Promise<string | null> {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) {
          useAuthStore.getState().clear();
          return null;
        }
        const body = (await res.json()) as SessionPayload;
        useAuthStore.getState().setSession(body.accessToken, body.roles);
        return body.accessToken;
      })
      .catch(() => {
        useAuthStore.getState().clear();
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
  useAuthStore.getState().clear();
}
