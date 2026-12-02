"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudyProfile } from "../../api";
import { OnboardingWizard } from "./onboarding-wizard";

export function OnboardingScreen() {
  const { data, isPending, isError, refetch } = useStudyProfile();

  if (isPending) {
    return (
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-10" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-lg">Không tải được hồ sơ học tập.</p>
        <Button className="mt-4" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }
  return <OnboardingWizard initial={data} />;
}
