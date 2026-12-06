"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { isAdmin, useAuthStore } from "@/lib/auth/auth-store";
import { refreshSession } from "@/lib/auth/session";

/**
 * Bao ve khu can dang nhap: khi tai trang, access token (chi nam trong bo nho) chua co -> lam moi
 * tu cookie httpOnly; that bai thi ve trang dang nhap. requireAdmin: chan nguoi khong co quyen ADMIN.
 */
export function AuthGate({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const router = useRouter();
  const { status, roles } = useAuthStore();

  useEffect(() => {
    if (status === "unknown") {
      void refreshSession();
    } else if (status === "anonymous") {
      router.replace(`/dang-nhap?next=${encodeURIComponent(window.location.pathname)}`);
    } else if (requireAdmin && !isAdmin(roles)) {
      router.replace("/bang-dieu-khien");
    }
  }, [status, roles, requireAdmin, router]);

  if (status !== "authenticated" || (requireAdmin && !isAdmin(roles))) {
    return (
      <div className="mx-auto max-w-300 space-y-4 p-8" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32" />
      </div>
    );
  }
  return <>{children}</>;
}
