import type { Metadata } from "next";
import { UnderConstruction } from "@/components/common/under-construction";

export const metadata: Metadata = { title: "Ma trận đề" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return <UnderConstruction title="Ma trận đề" prompt="prompt-ui-quan-tri-HSA.md (C7)" />;
}
