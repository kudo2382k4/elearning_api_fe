import type { Metadata } from "next";
import { ExamHistory } from "@/features/exam/components/exam-history";

export const metadata: Metadata = { title: "Lịch sử thi thử" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamHistoryPage() {
  return <ExamHistory />;
}
