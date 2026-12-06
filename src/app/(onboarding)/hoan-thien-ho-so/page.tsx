import type { Metadata } from "next";
import { OnboardingScreen } from "@/features/account/components/onboarding/onboarding-screen";

export const metadata: Metadata = { title: "Hoàn thiện hồ sơ" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function OnboardingPage() {
  return <OnboardingScreen />;
}
