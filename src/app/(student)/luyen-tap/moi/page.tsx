import type { Metadata } from "next";
import { Suspense } from "react";
import { CreatePracticeForm } from "@/features/practice/components/create-practice-form";

export const metadata: Metadata = { title: "Tạo lượt luyện tập" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <CreatePracticeForm />
    </Suspense>
  );
}
