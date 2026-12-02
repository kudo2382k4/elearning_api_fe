import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionsPage } from "@/features/questionbank/components/admin/questions-page";

export const metadata: Metadata = { title: "Ngân hàng câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <QuestionsPage />
    </Suspense>
  );
}
