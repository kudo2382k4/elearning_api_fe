import { AuthGate } from "@/components/layout/auth-gate";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
