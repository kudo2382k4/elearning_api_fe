"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  BookOpenText,
  FlaskConical,
  BrainCircuit,
  CircleCheck,
  CircleHelp,
  Gauge,
  Hourglass,
  Info,
  Lightbulb,
  Play,
  Sigma,
  Timer,
  TrendingUp,
  Zap,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { ProgressBar } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { isSubjectCode, partStyle, subjectPart, subjectShort } from "@/config/subjects";
import { contentKeys, fetchTopicTree, flattenTree } from "@/features/content/api";
import { SubjectTabs } from "@/features/content/components/subject-tabs";
import { cn } from "@/lib/utils/cn";
import { formatDuration, formatRate } from "@/lib/utils/format";
import { practiceHref, topicPracticeHref, useAbilities, useBreakdown } from "../api";
import {
  DIFFICULTY_LABEL,
  MASTERY_LABEL,
  MASTERY_ORDER,
  type Ability,
  type Breakdown,
  type MasteryLevel,
} from "../types";
import { MASTERY_STYLE, MasteryChip } from "./mastery-chip";

const PART_ICON: Record<number, typeof Sigma> = { 1: Sigma, 2: BookOpenText, 3: FlaskConical };

const PART_BLOCK: Record<number, string> = {
  1: "Khối tư duy định lượng",
  2: "Khối tư duy định tính",
  3: "Khối khoa học / tiếng Anh",
};

const TILE: { level: MasteryLevel; icon: typeof CircleCheck }[] = [
  { level: "SOLID", icon: CircleCheck },
  { level: "NEEDS_WORK", icon: AlertTriangle },
  { level: "WEAK", icon: Info },
  { level: "INSUFFICIENT_DATA", icon: CircleHelp },
];

export function AbilityReport() {
  const router = useRouter();
  const params = useSearchParams();
  const subject = isSubjectCode(params.get("mon")) ? params.get("mon") : null;
  const [levelFilter, setLevelFilter] = useState<MasteryLevel | null>(null);
  const abilities = useAbilities(subject);
  const all = useAbilities(null); // dem cho tab "Tat ca mon"

  const setSubject = (code: string | null) => {
    setLevelFilter(null);
    router.replace(code ? `/nang-luc?mon=${code}` : "/nang-luc", { scroll: false });
  };

  const list = useMemo(() => abilities.data ?? [], [abilities.data]);
  const counts = useMemo(() => {
    const c: Record<MasteryLevel, number> = { SOLID: 0, NEEDS_WORK: 0, WEAK: 0, INSUFFICIENT_DATA: 0 };
    list.forEach((a) => c[a.masteryLevel]++);
    return c;
  }, [list]);

  return (
    <>
      <PageHeader
        eyebrow="Báo cáo chuẩn hóa năng lực HSA"
        title="Năng lực của bạn"
        description="Bản đồ mạnh – yếu theo từng chuyên đề, tính từ các câu bạn đã làm khi luyện tập và thi thử."
      />

      <SubjectTabs
        value={subject}
        onChange={setSubject}
        allowAll
        allCount={all.data?.length}
        variant="short"
        label="Lọc theo môn"
      />

      {abilities.isPending ? (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {TILE.map((t) => (
              <Skeleton key={t.level} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : abilities.isError ? (
        <Card className="text-destructive mt-6 p-5 text-sm" role="alert">
          Không tải được bản đồ năng lực. Vui lòng tải lại trang.
        </Card>
      ) : list.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={BarChart3}
            title={subject ? `Chưa có dữ liệu môn ${subjectShort(subject)}` : "Chưa có dữ liệu năng lực"}
            description="Làm bài luyện tập hoặc thi thử để hệ thống vẽ bản đồ năng lực của bạn."
            action={
              <div className="flex gap-3">
                <Button asChild>
                  <Link href="/luyen-tap">Luyện tập</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/thi-thu">Thi thử</Link>
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div
            className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
            role="group"
            aria-label="Lọc theo mức năng lực"
          >
            {TILE.map(({ level, icon: Icon }) => {
              const active = levelFilter === level;
              const s = MASTERY_STYLE[level];
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(active ? null : level)}
                  className={cn(
                    "bg-card focus-visible:ring-ring rounded-xl border p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    level === "INSUFFICIENT_DATA" && "bg-slate-50",
                    active ? "border-primary ring-primary/20 ring-2" : "hover:border-primary/40",
                  )}
                >
                  <span className="flex items-center justify-between">
                    <span className={cn("flex items-center gap-2 text-base font-semibold", s.text)}>
                      <span className={cn("size-2.5 rounded-full", s.dot)} aria-hidden />
                      {MASTERY_LABEL[level]}
                    </span>
                    <Icon className={cn("size-6", s.text)} aria-hidden />
                  </span>
                  <span className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-[34px] leading-none font-bold tabular-nums">{counts[level]}</span>
                    <span className="text-muted-foreground text-sm">chuyên đề</span>
                  </span>
                  <ProgressBar
                    value={list.length ? counts[level] / list.length : 0}
                    className="mt-4 h-1.5"
                    barClassName={s.bar}
                    label={`${MASTERY_LABEL[level]}: ${counts[level]} chuyên đề`}
                  />
                </button>
              );
            })}
          </div>

          <AbilityMap abilities={levelFilter ? list.filter((a) => a.masteryLevel === levelFilter) : list} />

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <BreakdownCards subject={subject} />
          </div>
        </>
      )}
    </>
  );
}

// ============================================================================
// Ban do chuyen de, nhom theo chuyen de cha
// ============================================================================

function AbilityMap({ abilities }: { abilities: Ability[] }) {
  const subjects = useMemo(() => [...new Set(abilities.map((a) => a.subjectCode))], [abilities]);
  // Ten chuyen de cha lay tu cay kien thuc (cong khai, da cache)
  const trees = useQueries({
    queries: subjects.map((code) => ({
      queryKey: contentKeys.tree(code),
      queryFn: () => fetchTopicTree(code),
      staleTime: 10 * 60_000,
    })),
  });
  // Nhom theo chuyen de goc (tang 1) cua cay kien thuc; chua tai xong cay thi tam nhom theo chuyen de cha
  const roots = useMemo(() => {
    const m = new Map<number, { id: number; name: string }>();
    trees.forEach((t) =>
      t.data?.topics.forEach((root) =>
        flattenTree([root]).forEach((n) => m.set(n.id, { id: root.id, name: root.name })),
      ),
    );
    return m;
  }, [trees]);

  const groups = useMemo(() => {
    const byKey = new Map<string, { subject: string; key: number; title: string; items: Ability[] }>();
    for (const a of abilities) {
      const root = roots.get(a.topicId);
      const keyId = root?.id ?? a.parentId ?? a.topicId;
      const key = `${a.subjectCode}:${keyId}`;
      if (!byKey.has(key))
        byKey.set(key, { subject: a.subjectCode, key: keyId, title: root?.name ?? "", items: [] });
      byKey.get(key)!.items.push(a);
    }
    const rank = (items: Ability[]) => Math.min(...items.map((i) => MASTERY_ORDER.indexOf(i.masteryLevel)));
    return [...byKey.values()]
      .map((g) => ({
        ...g,
        items: [...g.items].sort(
          (x, y) => MASTERY_ORDER.indexOf(x.masteryLevel) - MASTERY_ORDER.indexOf(y.masteryLevel),
        ),
      }))
      .sort((x, y) => rank(x.items) - rank(y.items));
  }, [abilities, roots]);

  if (!abilities.length) {
    return (
      <p className="text-muted-foreground mt-6 rounded-xl border border-dashed p-6 text-center text-sm">
        Không có chuyên đề nào ở mức này.
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {groups.map((g) => {
        const part = subjectPart(g.subject);
        const title = g.title || g.items[0]?.topicName || "";
        const PartIcon = PART_ICON[part] ?? Sigma;
        const levelCounts = MASTERY_ORDER.map(
          (l) => [l, g.items.filter((i) => i.masteryLevel === l).length] as const,
        ).filter(([, n]) => n);
        return (
          <Card key={`${g.subject}-${g.key}`} className="overflow-hidden">
            <div className="bg-primary-soft/60 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-4">
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl text-white",
                    partStyle(part).bg,
                  )}
                >
                  <PartIcon className="size-6" aria-hidden />
                </span>
                <div>
                  <p className="text-primary text-[13px] font-semibold tracking-wide uppercase">
                    Môn {subjectShort(g.subject)} · {PART_BLOCK[part] ?? ""}
                  </p>
                  <h2 className="text-base font-semibold">{title || "Chuyên đề"}</h2>
                </div>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                {levelCounts.map(([l, n]) => (
                  <li key={l} className="flex items-center gap-1.5">
                    <span className={cn("size-2 rounded-full", MASTERY_STYLE[l].dot)} aria-hidden />
                    {n} {MASTERY_LABEL[l]}
                  </li>
                ))}
              </ul>
            </div>
            <ul className="space-y-3 p-4 sm:p-6">
              {g.items.map((a) => (
                <AbilityRow key={a.topicId} a={a} />
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

function SpeedBadge({ a }: { a: Ability }) {
  const bench = formatDuration(a.benchmarkMs);
  if (a.avgTimeMs == null || a.masteryLevel === "INSUFFICIENT_DATA") {
    return (
      <span className="text-muted-foreground text-right text-[13px] leading-tight">
        Chưa đo được tốc độ
        <br />
        <span className="opacity-70">Chuẩn HSA: {bench}/câu</span>
      </span>
    );
  }
  const diffSec = Math.round((a.avgTimeMs - a.benchmarkMs) / 1000);
  const badge = a.slow
    ? { cls: "bg-amber-50 text-amber-700", icon: Hourglass, text: `Chậm hơn chuẩn (chuẩn ${bench})` }
    : diffSec <= -10
      ? { cls: "bg-primary-soft text-primary", icon: Zap, text: `Rất nhanh (${diffSec}s so chuẩn)` }
      : { cls: "bg-emerald-50 text-emerald-700", icon: CircleCheck, text: `Đạt chuẩn (${bench})` };
  const Icon = badge.icon;
  return (
    <span className="flex flex-col items-end gap-1.5">
      <span className="flex items-center gap-1.5 text-[15px] font-semibold tabular-nums">
        <Timer className="size-4" aria-hidden />
        {formatDuration(a.avgTimeMs)}
        <span className="text-muted-foreground text-xs font-normal">/câu</span>
      </span>
      <span
        className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", badge.cls)}
      >
        <Icon className="size-3.5" aria-hidden />
        {badge.text}
      </span>
    </span>
  );
}

function AbilityRow({ a }: { a: Ability }) {
  const insufficient = a.masteryLevel === "INSUFFICIENT_DATA";
  const s = MASTERY_STYLE[a.masteryLevel];
  const need = Math.max(1, a.minRequired - a.attempted);
  const action =
    a.masteryLevel === "SOLID"
      ? {
          href: practiceHref({
            type: "TOPIC",
            topicIds: [a.topicId],
            count: 10,
            difficulties: ["APPLICATION", "HIGH_APPLICATION"],
          }),
          label: "Luyện nâng cao",
          icon: TrendingUp,
          primary: false,
        }
      : insufficient
        ? {
            href: topicPracticeHref(a.topicId, "LEARN", need),
            label: `Làm thêm ${need} câu`,
            icon: CircleCheck,
            primary: false,
          }
        : { href: topicPracticeHref(a.topicId), label: "Luyện ngay", icon: Play, primary: true };
  const Icon = action.icon;

  return (
    <li className="bg-background grid gap-4 rounded-xl p-4 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto_auto] lg:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-semibold">{a.topicName ?? `Chuyên đề #${a.topicId}`}</h3>
          <MasteryChip level={a.masteryLevel} />
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-foreground/75">
            {insufficient ? "Tiến độ thu thập dữ liệu:" : "Đúng 20 câu gần nhất:"}
          </span>
          <span className={cn("font-semibold tabular-nums", insufficient ? "text-foreground/75" : s.text)}>
            {insufficient ? `${a.attempted} / ${a.minRequired} câu` : formatRate(a.recentCorrectRate, 0)}
          </span>
        </div>
        <ProgressBar
          value={insufficient ? a.attempted / a.minRequired : (a.recentCorrectRate ?? 0)}
          className="mt-1.5"
          barClassName={s.bar}
          dashed={insufficient}
          label={insufficient ? "Tiến độ thu thập dữ liệu" : "Tỉ lệ đúng 20 câu gần nhất"}
        />
      </div>
      <p className="text-muted-foreground flex items-center gap-1.5 text-[13px]">
        <Gauge className="size-4 shrink-0" aria-hidden />
        {insufficient
          ? `Đã làm ${a.attempted}/${a.minRequired} câu cần để hệ thống đánh giá`
          : `${a.attempted} câu đã làm · đúng ${formatRate(a.correctRate, 0)} tổng số câu`}
      </p>
      <SpeedBadge a={a} />
      <Button
        asChild
        variant={action.primary ? "default" : "secondary"}
        className={cn("lg:min-w-36", !action.primary && "text-primary")}
      >
        <Link href={action.href}>
          {action.label} <Icon aria-hidden />
        </Link>
      </Button>
    </li>
  );
}

// ============================================================================
// Phan tich theo muc do + Dung nhung cham
// ============================================================================

function rateText(rate: number | null) {
  if (rate == null) return "text-muted-foreground";
  return rate < 0.5 ? "text-mastery-weak" : rate < 0.75 ? "text-mastery-needs-work" : "text-mastery-solid";
}

function rateColor(rate: number | null) {
  if (rate == null) return "bg-slate-300";
  return rate < 0.5 ? "bg-mastery-weak" : rate < 0.75 ? "bg-mastery-needs-work" : "bg-mastery-solid";
}

/** Nhan xet tu dong tu so lieu theo muc do (chi xet muc co tu 5 cau). */
export function difficultyInsight(stats: Breakdown["byDifficulty"]): string | null {
  const usable = stats.filter((s) => s.attempted >= 5 && s.correctRate != null);
  if (usable.length < 2) return null;
  const easy = usable[0];
  const harder = usable.slice(1).filter((s) => (s.correctRate ?? 0) > (easy.correctRate ?? 0));
  if (harder.length) {
    const best = harder.reduce((x, y) => ((y.correctRate ?? 0) > (x.correctRate ?? 0) ? y : x));
    return `Bạn mất điểm ở câu ${DIFFICULTY_LABEL[easy.difficulty].toUpperCase()} (${formatRate(easy.correctRate, 0)}) nhiều hơn câu ${DIFFICULTY_LABEL[best.difficulty].toUpperCase()} (${formatRate(best.correctRate, 0)}) — có thể do đọc ẩu hoặc làm vội kiến thức nền. Hãy kiểm tra lại đề cẩn thận trước khi chọn đáp án nhanh.`;
  }
  const weakest = usable.reduce((x, y) => ((y.correctRate ?? 1) < (x.correctRate ?? 1) ? y : x));
  return `Tỉ lệ đúng giảm dần theo độ khó — đúng hướng. Mức ${DIFFICULTY_LABEL[weakest.difficulty].toUpperCase()} (${formatRate(weakest.correctRate, 0)}) là nơi cần luyện thêm để tăng điểm.`;
}

function BreakdownCards({ subject }: { subject: string | null }) {
  const [days, setDays] = useState(30);
  const { data, isPending } = useBreakdown(subject, days);
  const insight = data ? difficultyInsight(data.byDifficulty) : null;
  const slowIds = data?.slowButCorrect.map((s) => s.topicId) ?? [];

  return (
    <>
      <Card className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="bg-primary-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
              <BrainCircuit className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-semibold">Phân tích theo mức độ</h2>
              <p className="text-muted-foreground text-[13px]">Dữ liệu tổng hợp trong {days} ngày qua</p>
            </div>
          </div>
          <NativeSelect
            aria-label="Khoảng thời gian"
            value={String(days)}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 w-32 text-sm"
          >
            <option value="7">7 ngày</option>
            <option value="30">30 ngày</option>
            <option value="90">90 ngày</option>
          </NativeSelect>
        </div>
        {isPending || !data ? (
          <Skeleton className="mt-6 h-48" />
        ) : data.totalAnswered === 0 ? (
          <p className="text-muted-foreground mt-6 text-sm">Chưa có câu nào trong {days} ngày qua.</p>
        ) : (
          <>
            <ol className="mt-6 space-y-4">
              {data.byDifficulty.map((d, i) => (
                <li key={d.difficulty}>
                  <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span>
                      <strong>
                        {i + 1}. {DIFFICULTY_LABEL[d.difficulty]}
                      </strong>
                      <span className="text-muted-foreground"> · {d.attempted} câu</span>
                    </span>
                    <span className="flex gap-4 tabular-nums">
                      <span className="text-muted-foreground">{formatDuration(d.avgTimeMs)}/câu</span>
                      <strong className={rateText(d.correctRate)}>Đúng {formatRate(d.correctRate, 0)}</strong>
                    </span>
                  </div>
                  <ProgressBar
                    value={d.correctRate ?? 0}
                    className="h-3"
                    barClassName={rateColor(d.correctRate)}
                    label={`${DIFFICULTY_LABEL[d.difficulty]}: đúng ${formatRate(d.correctRate, 0)}`}
                  />
                </li>
              ))}
            </ol>
            {insight && (
              <div className="bg-primary-soft/70 mt-6 rounded-xl p-5">
                <p className="text-primary flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
                  <Lightbulb className="size-4" aria-hidden /> Nhận xét tự động
                </p>
                <p className="text-foreground/85 mt-2 text-sm leading-relaxed">{insight}</p>
              </div>
            )}
          </>
        )}
      </Card>

      <Card className="flex flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
              <Hourglass className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-semibold">Chuyên đề đúng nhưng chậm</h2>
              <p className="text-muted-foreground text-[13px]">Thời gian làm đúng vượt chuẩn HSA</p>
            </div>
          </div>
          {!!slowIds.length && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
              <AlertTriangle className="size-3.5" aria-hidden /> Cần tối ưu
            </span>
          )}
        </div>
        {isPending || !data ? (
          <Skeleton className="mt-6 h-48" />
        ) : !data.slowButCorrect.length ? (
          <p className="text-muted-foreground mt-6 text-sm">
            Không có chuyên đề nào bạn làm đúng mà chậm hơn chuẩn — tốc độ đang tốt!
          </p>
        ) : (
          <>
            <p className="text-foreground/75 mt-5 text-sm leading-relaxed">
              Bạn làm đúng nhưng tốn thời gian hơn mức cho phép, dễ thiếu giờ cho các câu phân loại.
            </p>
            <ul className="mt-4 space-y-3">
              {data.slowButCorrect.map((t) => {
                const over = Math.round((t.avgCorrectTimeMs - t.benchmarkMs) / 1000);
                return (
                  <li
                    key={t.topicId}
                    className="bg-background flex items-center justify-between gap-3 rounded-xl p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">{t.topicName}</p>
                      <p className="mt-0.5 text-sm">
                        <span className="text-mastery-weak font-semibold tabular-nums">
                          {formatDuration(t.avgCorrectTimeMs)}/câu
                        </span>
                        <span className="text-muted-foreground">
                          {" "}
                          (Chuẩn {formatDuration(t.benchmarkMs)} · Chậm +{over}s)
                        </span>
                      </p>
                    </div>
                    <Link
                      href={topicPracticeHref(t.topicId, "TIMED")}
                      className="text-primary hover:bg-primary-soft rounded-md p-2"
                      aria-label={`Luyện bấm giờ ${t.topicName}`}
                      title="Luyện bấm giờ"
                    >
                      <Timer className="size-5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50/70 p-4 lg:mt-auto">
              <p className="text-sm">
                <strong>Lời khuyên ôn tập:</strong> bật chế độ luyện tập bấm giờ để tối ưu tốc độ.
              </p>
              <Button asChild variant="secondary" size="sm" className="text-primary">
                <Link
                  href={practiceHref({
                    type: "TOPIC",
                    topicIds: slowIds.slice(0, 20),
                    count: 10,
                    mode: "TIMED",
                  })}
                >
                  Luyện bấm giờ
                </Link>
              </Button>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
