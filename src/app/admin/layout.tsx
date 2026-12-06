import { AdminShell } from "@/components/layout/admin/admin-shell";
import { AuthGate } from "@/components/layout/auth-gate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate requireAdmin>
      <AdminShell>{children}</AdminShell>
    </AuthGate>
  );
}
