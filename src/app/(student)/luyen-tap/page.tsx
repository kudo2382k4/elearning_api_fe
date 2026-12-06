import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeHome } from "@/features/practice/components/practice-home";

export const metadata: Metadata = { title: "Luyện tập" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <PracticeHome />
    </Suspense>
  );
}
