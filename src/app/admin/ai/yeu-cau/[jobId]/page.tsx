import type { Metadata } from "next";
import { Suspense } from "react";
import { JobDetailPage } from "@/features/aigen/components/job-detail-page";

export const metadata: Metadata = { title: "Kết quả yêu cầu sinh" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <JobDetailPage />
    </Suspense>
  );
}
