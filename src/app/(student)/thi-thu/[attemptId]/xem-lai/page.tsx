import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamReviewView } from "@/features/exam/components/exam-review-view";

export const metadata: Metadata = { title: "Xem lại bài thi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamReviewPage() {
  return (
    <Suspense>
      <ExamReviewView />
    </Suspense>
  );
}
