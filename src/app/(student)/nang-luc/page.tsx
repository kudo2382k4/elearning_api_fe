import type { Metadata } from "next";
import { Suspense } from "react";
import { AbilityReport } from "@/features/learning/components/ability-report";

export const metadata: Metadata = { title: "Năng lực" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function AbilityPage() {
  return (
    <Suspense>
      <AbilityReport />
    </Suspense>
  );
}
