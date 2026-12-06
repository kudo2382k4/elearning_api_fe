import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateJobPage } from "@/features/aigen/components/create-job-page";

export const metadata: Metadata = { title: "Tạo yêu cầu sinh câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <CreateJobPage />
    </Suspense>
  );
}
