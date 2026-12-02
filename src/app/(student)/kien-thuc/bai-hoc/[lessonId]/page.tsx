import type { Metadata } from "next";
import { LessonView } from "@/features/content/components/lesson-view";

export const metadata: Metadata = { title: "Bài học" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function LessonPage() {
  return <LessonView />;
}
