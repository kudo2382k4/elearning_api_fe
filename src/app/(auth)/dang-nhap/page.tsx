import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/features/auth/components/auth-layouts";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <AuthSplitLayout
      panelTitle="Sẵn sàng cho kỳ thi HSA"
      panelText="Trải nghiệm làm bài thi mô phỏng thực tế và theo dõi tiến độ cá nhân hóa."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
