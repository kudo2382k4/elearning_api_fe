import type { Metadata } from "next";
import { Suspense } from "react";
import { JobsPage } from "@/features/aigen/components/jobs-page";

export const metadata: Metadata = { title: "Yêu cầu sinh câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <JobsPage />
    </Suspense>
  );
}
