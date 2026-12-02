import type { Metadata } from "next";
import { UnderConstruction } from "@/components/common/under-construction";

export const metadata: Metadata = { title: "Kiến thức" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return <UnderConstruction title="Kiến thức" prompt="prompt-ui-khu-hoc-sinh-HSA.md (C2, C3)" />;
}
