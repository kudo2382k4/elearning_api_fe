import type { Metadata } from "next";
import { BlueprintDraftScreen } from "@/features/blueprint-ai/components/blueprint-draft-page";

export const metadata: Metadata = { title: "Bản nháp ma trận từ AI" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return <BlueprintDraftScreen />;
}
