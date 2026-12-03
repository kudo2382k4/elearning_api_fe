"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePractice } from "../api";
import { LearnRunner } from "./learn-runner";
import { TimedRunner } from "./timed-runner";

/** /luyen-tap/{id}: chon LearnRunner / TimedRunner theo che do; luot da ket thuc -> sang ket qua. */
export function PracticeRunnerPage() {
  const params = useParams<{ practiceId: string }>();
  const id = Number(params.practiceId) || null;
  const router = useRouter();
  const q = usePractice(id);
  const done = q.data && q.data.status !== "IN_PROGRESS";

  React.useEffect(() => {
    if (done) router.replace(`/luyen-tap/${id}/ket-qua`);
  }, [done, id, router]);

  if (q.isError) {
    return (
      <EmptyState
        icon={SearchX}
        title="Không tìm thấy lượt luyện tập"
        description="Lượt này không tồn tại hoặc không thuộc tài khoản của bạn."
        action={
          <Button asChild>
            <Link href="/luyen-tap">Về trang luyện tập</Link>
          </Button>
        }
      />
    );
  }
  if (!q.data || done) {
    return (
      <div className="mx-auto max-w-[760px] space-y-4">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  // key = id: doi luot thi khoi tao lai toan bo trang thai runner
  return q.data.mode === "LEARN" ? (
    <LearnRunner key={id} state={q.data} />
  ) : (
    <TimedRunner key={id} state={q.data} />
  );
}
