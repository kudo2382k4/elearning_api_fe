import type { Metadata } from "next";
import { Suspense } from "react";
import { PassageScreen } from "@/features/questionbank/components/admin/passage-detail";

export const metadata: Metadata = { title: "Ngữ liệu chùm" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <PassageScreen />
    </Suspense>
  );
}
