"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { fetchProfile } from "@/features/account/api";
import { isAdmin } from "@/lib/auth/auth-store";
import type { Session } from "../types";

/** Chi cho phep chuyen toi duong dan noi bo (chan open redirect kieu ?next=https://...). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

/**
 * Sau khi co phien: admin -> /admin; hoc sinh chua hoan thien ho so -> /hoan-thien-ho-so;
 * con lai -> trang dinh vao truoc do (next) hoac bang dieu khien.
 */
export function usePostLoginRedirect() {
  const router = useRouter();
  return useCallback(
    async (session: Session, next?: string | null) => {
      const target = safeNext(next);
      if (isAdmin(session.roles)) {
        router.replace(target?.startsWith("/admin") ? target : "/admin");
        return;
      }
      try {
        const profile = await fetchProfile();
        if (profile.onboardingStatus === "PENDING") {
          router.replace("/hoan-thien-ho-so");
          return;
        }
      } catch {
        // khong lay duoc ho so thi van vao trang chinh; layout se kiem tra lai
      }
      router.replace(target && !target.startsWith("/admin") ? target : "/bang-dieu-khien");
    },
    [router],
  );
}
