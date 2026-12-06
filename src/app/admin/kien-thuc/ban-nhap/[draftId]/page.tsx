import type { Metadata } from "next";
import { Suspense } from "react";
import { DraftReviewScreen } from "@/features/lesson-ai/components/draft-review-page";

export const metadata: Metadata = { title: "Duyệt bản nháp bài học AI" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <DraftReviewScreen />
    </Suspense>
  );
}
