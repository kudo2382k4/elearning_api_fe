import type { Metadata } from "next";
import { Suspense } from "react";
import { NewQuestionScreen } from "@/features/questionbank/components/admin/question-screens";

export const metadata: Metadata = { title: "Soạn câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <NewQuestionScreen />
    </Suspense>
  );
}
