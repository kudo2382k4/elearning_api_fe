import { AuthGate } from "@/components/layout/auth-gate";
import { OnboardingGate } from "@/components/layout/student/onboarding-gate";
import { StudentShell } from "@/components/layout/student/student-shell";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <OnboardingGate>
        <StudentShell>{children}</StudentShell>
      </OnboardingGate>
    </AuthGate>
  );
}
