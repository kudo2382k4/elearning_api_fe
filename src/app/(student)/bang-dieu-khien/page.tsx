import type { Metadata } from "next";
import { DashboardWelcome } from "@/features/account/components/dashboard-welcome";

export const metadata: Metadata = { title: "Tổng quan" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function DashboardPage() {
  return <DashboardWelcome />;
}
