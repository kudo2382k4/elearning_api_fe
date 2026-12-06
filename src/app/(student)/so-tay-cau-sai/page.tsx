import type { Metadata } from "next";
import { Suspense } from "react";
import { WrongBookPage } from "@/features/practice/components/wrong-book-page";

export const metadata: Metadata = { title: "Sổ câu sai" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <WrongBookPage />
    </Suspense>
  );
}
