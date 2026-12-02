import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardLayout } from "@/features/auth/components/auth-layouts";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";

export const metadata: Metadata = { title: "Xác thực email" };

export default function VerifyEmailPage() {
  return (
    <AuthCardLayout>
      <Suspense>
        <VerifyEmailForm />
      </Suspense>
    </AuthCardLayout>
  );
}
