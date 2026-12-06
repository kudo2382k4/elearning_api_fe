import type { Metadata } from "next";
import { BlueprintList } from "@/features/exam/components/admin/blueprint-list";

export const metadata: Metadata = { title: "Ma trận đề" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return <BlueprintList />;
}
