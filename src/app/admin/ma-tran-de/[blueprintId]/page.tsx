import type { Metadata } from "next";
import { Suspense } from "react";
import { BlueprintScreen } from "@/features/exam/components/admin/blueprint-editor";

export const metadata: Metadata = { title: "Soạn ma trận đề" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <BlueprintScreen />
    </Suspense>
  );
}
