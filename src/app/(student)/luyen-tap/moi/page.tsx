import type { Metadata } from "next";
import { UnderConstruction } from "@/components/common/under-construction";

export const metadata: Metadata = { title: "Tạo lượt luyện tập" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function NewPracticePage() {
  return <UnderConstruction title="Tạo lượt luyện tập" prompt="prompt-ui-luyen-tap-HSA.md" />;
}
