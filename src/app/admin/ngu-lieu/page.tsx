import type { Metadata } from "next";
import { Suspense } from "react";
import { PassagesPage } from "@/features/questionbank/components/admin/passages-page";

export const metadata: Metadata = { title: "Ngữ liệu chùm" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <PassagesPage />
    </Suspense>
  );
}
