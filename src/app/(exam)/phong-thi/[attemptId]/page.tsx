import type { Metadata } from "next";
import { ExamRoomPlaceholder } from "@/features/exam/components/exam-room-placeholder";

export const metadata: Metadata = { title: "Phòng thi" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamRoomPage() {
  return <ExamRoomPlaceholder />;
}
