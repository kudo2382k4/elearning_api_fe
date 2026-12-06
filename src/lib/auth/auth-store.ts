"use client";

import { create } from "zustand";

export type AuthStatus = "unknown" | "authenticated" | "anonymous";

interface AuthState {
  /** Access token chi nam trong bo nho (khong localStorage) de giam rui ro XSS. */
  accessToken: string | null;
  roles: string[];
  status: AuthStatus;
  setSession: (accessToken: string, roles: string[]) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  roles: [],
  status: "unknown",
  setSession: (accessToken, roles) => set({ accessToken, roles, status: "authenticated" }),
  clear: () => set({ accessToken: null, roles: [], status: "anonymous" }),
}));

export const isAdmin = (roles: string[]) => roles.some((r) => r === "ADMIN" || r === "ROLE_ADMIN");
