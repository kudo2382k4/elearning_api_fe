import type { Metadata } from "next";
import { UnderConstruction } from "@/components/common/under-construction";

export const metadata: Metadata = { title: "Thi thử" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <UnderConstruction
      title="Thi thử"
      prompt="prompt-ui-khu-hoc-sinh-HSA.md (C4–C7) và prompt-ui-phong-thi-HSA.md"
    />
  );
}
