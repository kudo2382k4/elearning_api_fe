import type { Metadata } from "next";
import { UnderConstruction } from "@/components/common/under-construction";

export const metadata: Metadata = { title: "Ngân hàng câu hỏi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return <UnderConstruction title="Ngân hàng câu hỏi" prompt="prompt-ui-quan-tri-HSA.md (C3–C5)" />;
}
