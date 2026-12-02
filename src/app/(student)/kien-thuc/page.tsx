import type { Metadata } from "next";
import { Suspense } from "react";
import { KnowledgeBrowser } from "@/features/content/components/knowledge-browser";

export const metadata: Metadata = { title: "Kiến thức" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function KnowledgePage() {
  return (
    <Suspense>
      <KnowledgeBrowser />
    </Suspense>
  );
}
