import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeRunnerPage } from "@/features/practice/components/practice-runner-page";

export const metadata: Metadata = { title: "Làm bài luyện tập" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <PracticeRunnerPage />
    </Suspense>
  );
}
