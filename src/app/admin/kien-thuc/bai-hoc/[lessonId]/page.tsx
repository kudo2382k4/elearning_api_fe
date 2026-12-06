import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonEditorScreen } from "@/features/content/components/admin/lesson-editor";

export const metadata: Metadata = { title: "Soạn bài học" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <LessonEditorScreen />
    </Suspense>
  );
}
