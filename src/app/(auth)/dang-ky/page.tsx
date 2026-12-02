import type { Metadata } from "next";
import { AuthSplitLayout } from "@/features/auth/components/auth-layouts";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      panelSide="left"
      panelTitle="HSA Prep"
      panelText="Chuẩn bị cho kỳ thi với sự tự tin, không lo âu."
    >
      <RegisterForm />
    </AuthSplitLayout>
  );
}
