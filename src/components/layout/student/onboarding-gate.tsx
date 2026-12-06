"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/features/account/api";
import { isAdmin, useAuthStore } from "@/lib/auth/auth-store";

/**
 * Hoc sinh chua lam buoc "Hoan thien ho so" (PENDING) duoc dua vao /hoan-thien-ho-so.
 * Tai khoan quan tri khong can onboarding.
 */
export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data } = useProfile();
  const admin = useAuthStore((s) => isAdmin(s.roles));
  const pending = !admin && data?.onboardingStatus === "PENDING";

  useEffect(() => {
    if (pending) router.replace("/hoan-thien-ho-so");
  }, [pending, router]);

  return pending ? null : <>{children}</>;
}
