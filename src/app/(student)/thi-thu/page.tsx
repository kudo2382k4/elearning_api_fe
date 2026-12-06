import type { Metadata } from "next";
import { ExamLobby } from "@/features/exam/components/exam-lobby";

export const metadata: Metadata = { title: "Thi thử" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ExamLobbyPage() {
  return <ExamLobby />;
}
