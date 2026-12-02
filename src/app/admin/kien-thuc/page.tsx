import type { Metadata } from "next";
import { Suspense } from "react";
import { KnowledgeAdmin } from "@/features/content/components/admin/knowledge-admin";

export const metadata: Metadata = { title: "Quản trị kiến thức" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <KnowledgeAdmin />
    </Suspense>
  );
}
