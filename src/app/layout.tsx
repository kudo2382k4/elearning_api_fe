import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "HSA Prep – Luyện thi Đánh giá năng lực", template: "%s · HSA Prep" },
  description:
    "Nền tảng luyện thi Đánh giá năng lực HSA: ngân hàng câu hỏi, thi thử 3 phần, chẩn đoán năng lực.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
