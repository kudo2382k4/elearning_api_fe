"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreatePractice } from "@/features/practice/api";
import { savePracticeMeta } from "@/features/practice/config";
import { isApiError } from "@/lib/api/types";
import type { LessonDetail } from "../types";

/** Tao luot luyen tap che do Hoc voi dung cac cau tu kiem tra cua bai (dung lai trang lam bai luyen tap). */
export function QuickCheckButton({ lesson }: { lesson: LessonDetail }) {
  const router = useRouter();
  const create = useCreatePractice();
  const ids = lesson.quickCheckQuestionIds ?? [];
  return (
    <Button
      size="lg"
      disabled={!ids.length || create.isPending}
      onClick={() =>
        create.mutate(
          { type: "TOPIC", mode: "LEARN", topicIds: [lesson.topicId], questionIds: ids, count: ids.length },
          {
            onSuccess: (state) => {
              savePracticeMeta(state.practiceId, {
                label: `Tự kiểm tra · ${lesson.title}`,
                type: "TOPIC",
                topicIds: [lesson.topicId],
              });
              router.push(`/luyen-tap/${state.practiceId}`);
            },
            onError: (e) => toast.error(isApiError(e) ? e.message : "Không tạo được bài tự kiểm tra"),
          },
        )
      }
    >
      {create.isPending ? "Đang chuẩn bị…" : "Làm bài tự kiểm tra"}
    </Button>
  );
}
