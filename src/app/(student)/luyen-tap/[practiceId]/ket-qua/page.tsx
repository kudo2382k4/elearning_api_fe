import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeResult } from "@/features/practice/components/practice-result";

export const metadata: Metadata = { title: "Kết quả luyện tập" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <PracticeResult />
    </Suspense>
  );
}
