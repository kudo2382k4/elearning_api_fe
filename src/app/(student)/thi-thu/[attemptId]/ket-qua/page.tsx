import type { Metadata } from "next";
import { ExamResultView } from "@/features/exam/components/exam-result-view";

export const metadata: Metadata = { title: "Kết quả thi thử" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamResultPage() {
  return <ExamResultView />;
}
