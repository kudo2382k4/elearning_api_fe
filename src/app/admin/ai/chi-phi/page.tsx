import type { Metadata } from "next";
import { Suspense } from "react";
import { UsagePage } from "@/features/aigen/components/usage-page";

export const metadata: Metadata = { title: "Chi phí AI" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <UsagePage />
    </Suspense>
  );
}
