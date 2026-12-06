import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamInstructionScreen } from "@/features/exam/components/exam-instruction-screen";

export const metadata: Metadata = { title: "Hướng dẫn làm bài" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamInstructionPage() {
  return (
    <Suspense>
      <ExamInstructionScreen />
    </Suspense>
  );
}
