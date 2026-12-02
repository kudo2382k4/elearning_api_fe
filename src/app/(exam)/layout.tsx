import { AuthGate } from "@/components/layout/auth-gate";

/** Phong thi: toan man hinh, khong sidebar. */
export default function ExamLayout({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
