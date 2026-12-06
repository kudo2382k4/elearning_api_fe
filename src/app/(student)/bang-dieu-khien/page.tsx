import type { Metadata } from "next";
import { Dashboard } from "@/features/learning/components/dashboard";

export const metadata: Metadata = { title: "Tổng quan" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function DashboardPage() {
  return <Dashboard />;
}
