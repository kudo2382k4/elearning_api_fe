import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsPage } from "@/features/aigen/components/documents-page";

export const metadata: Metadata = { title: "Tài liệu nguồn · AI sinh đề" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <DocumentsPage />
    </Suspense>
  );
}
