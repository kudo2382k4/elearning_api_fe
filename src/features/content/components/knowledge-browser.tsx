"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  ChevronRight,
  CirclePlay,
  Info,
  Network,
  NotebookPen,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { ProgressBar } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SUBJECT_META, isSubjectCode, type SubjectCode } from "@/config/subjects";
import { topicPracticeHref, useAbilities, wrongBookPracticeHref } from "@/features/learning/api";
import { MASTERY_STYLE, MasteryChip } from "@/features/learning/components/mastery-chip";
import type { Ability } from "@/features/learning/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatRate, formatSecondsLong } from "@/lib/utils/format";
import { findPath, firstLeaf, useLessons, useTopicTree } from "../api";
import type { TopicNode } from "../types";
import { SubjectTabs } from "./subject-tabs";
import { TopicTree } from "./topic-tree";

/**
 * Man Kien thuc: /kien-thuc/[subjectCode]?chuyenDe=ID.
 * Desktop: cay ben trai + chi tiet ben phai. Mobile: chi cay; chon chuyen de -> man chi tiet co nut quay lai.
 */
export function KnowledgeBrowser() {
  const router = useRouter();
  const routeParams = useParams<{ subjectCode?: string }>();
  const search = useSearchParams();
  const raw = routeParams.subjectCode?.toUpperCase();
  const subject: SubjectCode = isSubjectCode(raw) ? raw : "MATH";
  const topicParam = Number(search.get("chuyenDe")) || null;

  const tree = useTopicTree(subject);
  const abilities = useAbilities(subject);
  const abilityMap = useMemo(
    () => new Map((abilities.data ?? []).map((a) => [a.topicId, a])),
    [abilities.data],
  );
  // Mo/dong do nguoi dung bam (ghi de); mac dinh mo san cac tang cha cua chuyen de dang chon
  const [overrides, setOverrides] = useState<Map<number, boolean>>(() => new Map());

  const topics = useMemo(() => tree.data?.topics ?? [], [tree.data]);
  // Desktop chua chon -> mac dinh nut la dau tien; mobile chua chon -> hien cay
  const fallback = useMemo(() => firstLeaf(topics), [topics]);
  const selectedId = topicParam ?? fallback?.id ?? null;
  const path = useMemo(() => (selectedId ? findPath(topics, selectedId) : null), [topics, selectedId]);
  const selected = path?.at(-1) ?? null;

  const expanded = useMemo(() => {
    const set = new Set<number>((path ?? []).map((p) => p.id).filter((id) => overrides.get(id) !== false));
    overrides.forEach((open, id) => open && set.add(id));
    return set;
  }, [path, overrides]);

  const toggle = (id: number, open?: boolean) =>
    setOverrides((prev) => new Map(prev).set(id, open ?? !expanded.has(id)));

  const select = (n: TopicNode) =>
    router.replace(`/kien-thuc/${subject.toLowerCase()}?chuyenDe=${n.id}`, { scroll: false });

  const notFound = tree.isError && isApiError(tree.error) && tree.error.status === 404;

  return (
    <>
      <div className={cn(topicParam && "hidden lg:block")}>
        <PageHeader
          eyebrow="Ngân hàng học liệu chuẩn hoá"
          title="Kiến thức"
          description="Cây chuyên đề theo đề cương HSA. Chọn chuyên đề để học lý thuyết hoặc luyện tập."
        />
        <SubjectTabs
          value={subject}
          onChange={(code) => code && router.push(`/kien-thuc/${code.toLowerCase()}`)}
        />
      </div>

      {notFound ? (
        <div className="mt-6">
          <EmptyState
            icon={Network}
            title="Không tìm thấy môn học"
            action={
              <Button asChild>
                <Link href="/kien-thuc">Về Kiến thức</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          <Card className={cn("p-4 sm:p-5 lg:col-span-5", topicParam && "hidden lg:block")}>
            <div className="mb-4 flex items-center justify-between gap-3 px-1">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Network className="text-primary size-5" aria-hidden /> Cây chuyên đề
              </h2>
              <span className="text-muted-foreground text-[13px]">{SUBJECT_META[subject].short}</span>
            </div>
            {tree.isPending ? (
              <div className="space-y-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-11" />
                ))}
              </div>
            ) : topics.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">Môn này chưa có chuyên đề.</p>
            ) : (
              <TopicTree
                nodes={topics}
                selectedId={selectedId}
                onSelect={select}
                abilities={abilityMap}
                expanded={expanded}
                onToggle={toggle}
              />
            )}
            <p className="bg-primary-soft/50 text-foreground/75 mt-5 flex items-start gap-3 rounded-lg p-4 text-[13px] leading-relaxed">
              <Info className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
              Chip màu bên cạnh chuyên đề là mức năng lực của bạn: Vững, Cần củng cố, Yếu hoặc Chưa đủ dữ liệu
              (dưới 10 câu).
            </p>
          </Card>

          <div className={cn("lg:col-span-7", !topicParam && "hidden lg:block")}>
            {selected && path ? (
              <TopicDetail
                subject={subject}
                topic={selected}
                path={path}
                ability={abilityMap.get(selected.id)}
              />
            ) : tree.isPending ? (
              <Skeleton className="h-96" />
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}

function TopicDetail({
  subject,
  topic,
  path,
  ability,
}: {
  subject: SubjectCode;
  topic: TopicNode;
  path: TopicNode[];
  ability: Ability | undefined;
}) {
  const lessons = useLessons(topic.id);
  const s = ability ? MASTERY_STYLE[ability.masteryLevel] : null;

  return (
    <Card className="p-5 sm:p-7">
      <Link
        href={`/kien-thuc/${subject.toLowerCase()}`}
        className="text-primary mb-4 inline-flex items-center gap-1.5 text-sm font-medium lg:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden /> Cây chuyên đề
      </Link>
      <nav aria-label="Vị trí" className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm">
        <span>{SUBJECT_META[subject].short}</span>
        {path.map((p, i) => (
          <span key={p.id} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5" aria-hidden />
            <span className={cn(i === path.length - 1 && "text-foreground font-medium")}>{p.name}</span>
          </span>
        ))}
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">{topic.name}</h2>
        {ability && <MasteryChip level={ability.masteryLevel} className="text-sm" />}
      </div>

      <div className="bg-background mt-5 flex flex-col gap-3 rounded-xl px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-foreground/80 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <TrendingUp className="text-primary size-4" aria-hidden />
          {ability ? (
            <>
              Bạn đã làm <strong className="text-foreground">{ability.attempted} câu</strong>
              <span aria-hidden>·</span>
              Đúng <strong className={s?.text}>{formatRate(ability.correctRate, 0)}</strong>
              {ability.avgTimeMs != null && (
                <>
                  <span aria-hidden>·</span>
                  TB{" "}
                  <strong className="text-foreground">{formatSecondsLong(ability.avgTimeMs / 1000)}</strong>
                  /câu
                </>
              )}
            </>
          ) : (
            "Bạn chưa làm câu nào ở chuyên đề này."
          )}
        </p>
        {ability && (
          <ProgressBar
            value={ability.correctRate ?? 0}
            className="h-1.5 sm:w-36"
            barClassName={s?.bar}
            label="Tỉ lệ đúng"
          />
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button asChild size="lg" className="h-14 text-base">
          <Link href={topicPracticeHref(topic.id)}>
            <CirclePlay className="size-5!" aria-hidden /> Luyện tập chuyên đề này
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="secondary"
          className="text-primary bg-primary-soft h-14 border-transparent text-base"
        >
          <Link href={wrongBookPracticeHref(subject)}>
            <NotebookPen className="size-5!" aria-hidden /> Ôn câu sai môn này
          </Link>
        </Button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          Danh sách bài học lý thuyết
          {lessons.data && (
            <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
              {lessons.data.length} bài
            </span>
          )}
        </h3>
      </div>

      <div className="mt-4">
        {lessons.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : lessons.isError ? (
          <p className="text-destructive text-sm" role="alert">
            {isApiError(lessons.error) ? lessons.error.message : "Không tải được danh sách bài học."}
          </p>
        ) : !lessons.data?.length ? (
          <EmptyState
            icon={BookOpenText}
            title="Chuyên đề này chưa có bài lý thuyết"
            description="Bạn vẫn có thể luyện tập ngay."
            action={
              <Button asChild size="sm">
                <Link href={topicPracticeHref(topic.id)}>Luyện tập ngay</Link>
              </Button>
            }
          />
        ) : (
          <ol className="space-y-3">
            {lessons.data.map((l, i) => (
              <li key={l.id}>
                <Link
                  href={`/kien-thuc/bai-hoc/${l.id}`}
                  className="group hover:border-primary/40 focus-visible:ring-ring flex gap-4 rounded-xl border p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:p-5"
                >
                  <span className="bg-primary-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="group-hover:text-primary block text-base font-semibold">{l.title}</span>
                    {l.summary && (
                      <span className="text-foreground/75 mt-1 line-clamp-2 block text-sm leading-relaxed">
                        {l.summary}
                      </span>
                    )}
                  </span>
                  <ArrowRight
                    className="text-foreground/50 group-hover:text-primary mt-1 size-5 shrink-0"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}
