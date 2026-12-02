import type { Metadata } from "next";
import { ExamFinishView } from "@/features/exam/components/paper/exam-finish-view";

export const metadata: Metadata = { title: "Kết quả bài thi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamFinishPage() {
  return <ExamFinishView />;
}
