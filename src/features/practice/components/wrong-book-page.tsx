"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, History, Play, Trophy } from "lucide-react";
import { Pagination, relativeTime } from "@/components/admin/admin-ui";
import { EmptyState } from "@/components/common/empty-state";
import { Markdown } from "@/components/common/markdown";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SUBJECT_CODES, isSubjectCode, subjectShort } from "@/config/subjects";
import { topicPracticeHref, useOverview, wrongBookPracticeHref } from "@/features/learning/api";
import { SubjectChip } from "@/features/learning/components/recommendation-list";
import { cn } from "@/lib/utils/cn";
import { useWrongBook } from "../api";

/** C6 — So cau sai (?mon=MATH&trang=2). Backend chon cau on theo do uu tien nen khong co nut lam tung cau. */
export function WrongBookPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const subject = isSubjectCode(sp.get("mon")) ? sp.get("mon") : null;
  const page = Math.max(1, Number(sp.get("trang")) || 1);
  const setQuery = (patch: Record<string, string | number | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "" || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const list = useWrongBook(subject, page, 10);
  const overview = useOverview();

  return (
    <>
      <PageHeader
        eyebrow="Ôn tập chủ động"
        title="Sổ câu sai"
        description="Làm đúng một câu 2 lần liên tiếp để đánh dấu đã thuộc. Làm sai lại, câu sẽ quay về sổ."
        actions={
          <div className="bg-primary-soft/50 flex items-center gap-5 rounded-2xl px-5 py-4">
            <div>
              <p className="text-2xl font-bold text-orange-700 tabular-nums">
                {overview.data?.wrongBookActive ?? "…"}
              </p>
              <p className="text-muted-foreground text-xs">câu cần ôn</p>
            </div>
            <div className="bg-border h-10 w-px" aria-hidden />
            <div>
              <p className="text-2xl font-bold text-green-700 tabular-nums">
                {overview.data?.wrongBookMastered ?? "…"}
              </p>
              <p className="text-muted-foreground text-xs">câu đã thuộc</p>
            </div>
            <Button asChild disabled={!overview.data?.wrongBookActive}>
              <Link href={wrongBookPracticeHref(subject ?? undefined, 10)}>
                <Play /> Ôn 10 câu
              </Link>
            </Button>
          </div>
        }
      />

      <Card className="mb-5 flex flex-wrap gap-2 rounded-2xl p-3" role="radiogroup" aria-label="Lọc theo môn">
        {[null, ...SUBJECT_CODES].map((code) => (
          <button
            key={code ?? "ALL"}
            type="button"
            role="radio"
            aria-checked={subject === code}
            onClick={() => setQuery({ mon: code, trang: null })}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold",
              subject === code ? "bg-primary text-white" : "bg-primary-soft/50 hover:bg-primary-soft",
            )}
          >
            {code ? subjectShort(code) : "Tất cả"}
          </button>
        ))}
      </Card>

      {list.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : !list.data?.items.length ? (
        <EmptyState
          icon={Trophy}
          title={
            subject ? `Không có câu sai môn ${subjectShort(subject)}` : "Sổ câu sai đang trống — tuyệt vời!"
          }
          description="Tiếp tục luyện để giữ phong độ."
          action={
            <Button asChild>
              <Link href="/luyen-tap">Luyện tập</Link>
            </Button>
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {list.data.items.map((e) => (
              <li key={e.questionId}>
                <Card className="flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <SubjectChip code={e.subjectCode} />
                      {e.topicName && <span className="text-muted-foreground">• {e.topicName}</span>}
                    </p>
                    <div className="mt-2 line-clamp-2 text-[15px] leading-relaxed">
                      <Markdown inline>{e.stemPreview}</Markdown>
                    </div>
                    <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-[13px]">
                      <History className="size-3.5 text-red-500" aria-hidden />
                      Sai {e.wrongCount} lần · lần gần nhất {relativeTime(e.lastWrongAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <span className="text-muted-foreground text-xs">Tiến độ thuộc</span>
                    <span
                      className="flex items-center gap-1.5"
                      aria-label={`Đã đúng ${e.correctStreak}/${e.streakToMaster} lần liên tiếp`}
                    >
                      {Array.from({ length: e.streakToMaster }, (_, i) => (
                        <span
                          key={i}
                          className={cn(
                            "size-3 rounded-full",
                            i < e.correctStreak ? "bg-[#16A34A]" : "bg-primary-soft",
                          )}
                        />
                      ))}
                      <span className="ml-1 text-xs tabular-nums">
                        {e.correctStreak}/{e.streakToMaster}
                      </span>
                    </span>
                  </div>
                  <Button
                    asChild
                    variant="secondary"
                    size="icon"
                    className="bg-primary-soft text-primary hidden shrink-0 rounded-full border-0 sm:inline-flex"
                  >
                    <Link
                      href={topicPracticeHref(e.topicId)}
                      aria-label={`Luyện chuyên đề ${e.topicName ?? ""}`}
                      title="Luyện chuyên đề này"
                    >
                      <ArrowRight />
                    </Link>
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
          <Card className="mt-4 overflow-hidden rounded-2xl">
            <Pagination
              page={list.data.page}
              size={list.data.size}
              total={list.data.totalElements}
              totalPages={list.data.totalPages}
              onPage={(n) => setQuery({ trang: n })}
            />
          </Card>
        </>
      )}
    </>
  );
}
