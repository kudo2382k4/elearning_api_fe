import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamReviewSheet } from "@/features/exam/components/paper/exam-review-sheet";

export const metadata: Metadata = { title: "Xem lại bài thi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamReviewPage() {
  return (
    <Suspense>
      <ExamReviewSheet />
    </Suspense>
  );
}
