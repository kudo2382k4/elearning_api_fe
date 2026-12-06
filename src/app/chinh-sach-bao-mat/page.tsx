import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Chính sách bảo mật" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Chính sách bảo mật</h1>
      <p className="text-muted-foreground mt-4">Nội dung đang được cập nhật.</p>
      <Link href="/dang-ky" className="text-primary mt-8 inline-block font-medium hover:underline">
        ← Quay lại đăng ký
      </Link>
    </main>
  );
}
