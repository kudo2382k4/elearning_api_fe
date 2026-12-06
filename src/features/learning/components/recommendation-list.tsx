import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { subjectShort, subjectStyle } from "@/config/subjects";
import { cn } from "@/lib/utils/cn";
import { practiceHref } from "../api";
import type { Recommendation } from "../types";
import { MasteryChip } from "./mastery-chip";

export function SubjectChip({ code, className }: { code: string; className?: string }) {
  return (
    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", subjectStyle(code).soft, className)}>
      {subjectShort(code)}
    </span>
  );
}

/** Danh sach goi y on tap; nut "Luyen N cau" mo tao luot luyen dien san suggestedPractice. */
export function RecommendationList({
  items,
  compact = false,
}: {
  items: Recommendation[];
  compact?: boolean;
}) {
  if (!items.length) {
    return (
      <div className="text-muted-foreground flex items-center gap-3 rounded-xl border border-dashed p-5 text-sm">
        <Lightbulb className="size-5 shrink-0" aria-hidden />
        Chưa có gợi ý — làm thêm vài bài luyện tập để hệ thống tìm ra chỗ cần ôn.
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {items.map((r) => (
        <li
          key={r.topicId}
          className={cn(
            "bg-background flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
            compact && "bg-card border",
          )}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <SubjectChip code={r.subjectCode} />
              <MasteryChip level={r.masteryLevel} />
              <span className="text-[15px] font-semibold">{r.topicName}</span>
            </div>
            <p className="text-foreground/75 mt-1.5 text-sm leading-relaxed">{r.reason}</p>
          </div>
          <Button
            asChild
            variant="secondary"
            size="sm"
            className="text-primary h-9 shrink-0 self-start px-4 text-sm sm:self-center"
          >
            <Link href={practiceHref({ ...r.suggestedPractice, mode: "LEARN" })}>
              Luyện {r.suggestedPractice.count} câu
            </Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
