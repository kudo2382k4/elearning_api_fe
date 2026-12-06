"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonDetail } from "@/features/content/types";
import { LessonAiBadge, useTopicLessonStatus } from "./lesson-ai-ui";
import { NormalizeDialog } from "./normalize-dialog";

/** Nhan khung + nut "Chuan hoa theo khung" (hoac mo ban nhap dang cho) tren trang soan bai. */
export function LessonAiActions({ lesson }: { lesson: LessonDetail }) {
  const status = useTopicLessonStatus(lesson.topicId);
  const state = status.of(lesson.id, lesson.templateVersion);
  const [open, setOpen] = React.useState(false);
  const hasText = lesson.materials.some((m) => m.type === "TEXT" && m.body?.trim());
  return (
    <>
      <LessonAiBadge state={state} />
      {state.kind === "draft" ? (
        <Button
          asChild
          size="sm"
          variant="secondary"
          className="h-9 border-violet-300 text-[#7C3AED] hover:bg-violet-50"
        >
          <Link href={`/admin/kien-thuc/ban-nhap/${state.draft.id}`}>
            <Sparkles /> Duyệt bản nháp AI
          </Link>
        </Button>
      ) : state.kind !== "running" ? (
        <Button
          size="sm"
          variant="secondary"
          className="h-9 border-violet-300 text-[#7C3AED] hover:bg-violet-50"
          disabled={!hasText}
          title={hasText ? undefined : "Bài chưa có học liệu chữ để chuẩn hóa"}
          onClick={() => setOpen(true)}
        >
          <Sparkles /> {state.kind === "normalized" ? "Chuẩn hóa lại" : "Chuẩn hóa theo khung"}
        </Button>
      ) : null}
      <NormalizeDialog
        open={open}
        onOpenChange={setOpen}
        target={{ kind: "lesson", id: lesson.id, title: lesson.title }}
      />
    </>
  );
}
