import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionDetailScreen } from "@/features/questionbank/components/admin/question-detail";

export const metadata: Metadata = { title: "Chi tiết câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <QuestionDetailScreen />
    </Suspense>
  );
}
