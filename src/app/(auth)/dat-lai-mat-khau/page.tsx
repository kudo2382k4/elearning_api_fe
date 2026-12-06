import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardLayout } from "@/features/auth/components/auth-layouts";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = { title: "Đặt lại mật khẩu", referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return (
    <AuthCardLayout className="max-w-[540px]">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthCardLayout>
  );
}
