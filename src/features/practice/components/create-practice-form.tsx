"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import {
  ArrowRight,
  BookmarkX,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Lightbulb,
  Shapes,
  Sparkles,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SUBJECT_CODES,
  SUBJECT_META,
  isSubjectCode,
  subjectShort,
  type SubjectCode,
} from "@/config/subjects";
import { contentKeys, fetchTopicTree, useTopicTree } from "@/features/content/api";
import type { TopicNode } from "@/features/content/types";
import { useAbilities, useOverview } from "@/features/learning/api";
import { MasteryChip } from "@/features/learning/components/mastery-chip";
import { DIFFICULTY_LABEL, type Ability, type Difficulty } from "@/features/learning/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useCreatePractice } from "../api";
import {
  COUNT_MAX,
  COUNT_MIN,
  MAX_TOPICS,
  defaultMinutes,
  savePracticeMeta,
  type PracticeMeta,
} from "../config";
import {
  PracticeErrorCode,
  type CreatePracticeRequest,
  type PracticeMode,
  type PracticeType,
} from "../types";

const DIFFS: Difficulty[] = ["RECOGNITION", "COMPREHENSION", "APPLICATION", "HIGH_APPLICATION"];
const ids = (v: string | null) =>
  (v ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

function walk(
  nodes: TopicNode[],
  fn: (n: TopicNode, parent: TopicNode | null) => void,
  parent: TopicNode | null = null,
) {
  nodes.forEach((n) => {
    fn(n, parent);
    walk(n.children ?? [], fn, n);
  });
}

/** C2 — Tao luot luyen tap; dien san tu query (?type=&topicIds=&subjectCode=&difficulties=&count=&mode=&lydo=). */
export function CreatePracticeForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const [type, setType] = React.useState<PracticeType>(
    sp.get("type") === "WRONG_BOOK" ? "WRONG_BOOK" : "TOPIC",
  );
  const presetSubject = sp.get("subjectCode");
  const presetTopics = ids(sp.get("topicIds"));
  const [subject, setSubject] = React.useState<SubjectCode | null>(
    isSubjectCode(presetSubject) ? presetSubject : presetTopics.length ? null : "MATH",
  );
  const [topicIds, setTopicIds] = React.useState<number[]>(presetTopics);
  const [difficulties, setDifficulties] = React.useState<Difficulty[]>(() => {
    const d = (sp.get("difficulties") ?? "")
      .split(",")
      .filter((x): x is Difficulty => DIFFS.includes(x as Difficulty));
    return d.length ? d : DIFFS;
  });
  const [count, setCount] = React.useState(() => {
    const c = Number(sp.get("count"));
    return Number.isInteger(c) && c >= 1 && c <= COUNT_MAX ? c : 10;
  });
  const [mode, setMode] = React.useState<PracticeMode>(sp.get("mode") === "TIMED" ? "TIMED" : "LEARN");
  const [minutes, setMinutes] = React.useState<number | null>(null);
  const [error, setError] = React.useState<{ message: string; hint?: string } | null>(null);
  const reason = sp.get("lydo");

  // Vao tu trang kien thuc chi co topicIds -> tim mon chua chuyen de do trong cay cac mon
  const needResolve = subject == null && presetTopics.length > 0;
  const trees = useQueries({
    queries: (needResolve ? SUBJECT_CODES : []).map((code) => ({
      queryKey: contentKeys.tree(code),
      queryFn: () => fetchTopicTree(code),
      staleTime: 10 * 60_000,
    })),
  });
  if (needResolve) {
    const found = SUBJECT_CODES.find((code, i) => {
      let hit = false;
      walk(trees[i]?.data?.topics ?? [], (n) => (hit ||= presetTopics.includes(n.id)));
      return hit;
    });
    if (found) setSubject(found);
    else if (trees.every((t) => t.isFetched)) setSubject("MATH");
  }

  const tree = useTopicTree(type === "TOPIC" ? subject : null);
  const abilities = useAbilities(null);
  const overview = useOverview();
  const create = useCreatePractice();

  const nodes = tree.data?.topics ?? [];
  const byId = new Map<number, { node: TopicNode; parent: TopicNode | null }>();
  walk(nodes, (n, parent) => byId.set(n.id, { node: n, parent }));
  const abilityOf = (id: number) => abilities.data?.find((a) => a.topicId === id);
  const isCovered = (id: number): boolean => {
    let p = byId.get(id)?.parent ?? null;
    while (p) {
      if (topicIds.includes(p.id)) return true;
      p = byId.get(p.id)?.parent ?? null;
    }
    return false;
  };
  const toggleTopic = (id: number) => {
    setError(null);
    setTopicIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= MAX_TOPICS) return cur;
      // chon cha -> bo cac con da chon (da bao gom)
      const desc = new Set<number>();
      walk(byId.get(id)?.node.children ?? [], (n) => desc.add(n.id));
      return [...cur.filter((x) => !desc.has(x)), id];
    });
  };

  const effectiveMinutes = minutes ?? defaultMinutes(count);
  const selectedNames = topicIds.map((id) => byId.get(id)?.node.name).filter(Boolean) as string[];
  const childCount = topicIds.reduce((n, id) => {
    let c = 0;
    walk(byId.get(id)?.node.children ?? [], () => c++);
    return n + c;
  }, 0);
  const subjectLabel = subject ? SUBJECT_META[subject].short : "";
  const label =
    type === "WRONG_BOOK"
      ? `Ôn sổ câu sai${subject ? ` · ${subjectLabel}` : ""}`
      : `${subjectLabel} · ${selectedNames.slice(0, 2).join(", ")}${selectedNames.length > 2 ? ` +${selectedNames.length - 2}` : ""}`;

  const submit = () => {
    setError(null);
    if (type === "TOPIC" && topicIds.length === 0) {
      setError({ message: "Luyện tập theo chuyên đề cần chọn ít nhất một chuyên đề" });
      return;
    }
    if (type === "TOPIC" && difficulties.length === 0) {
      setError({ message: "Chọn ít nhất một mức độ" });
      return;
    }
    const req: CreatePracticeRequest = {
      type,
      mode,
      count,
      ...(type === "TOPIC"
        ? { topicIds, ...(difficulties.length < DIFFS.length ? { difficulties } : {}) }
        : subject
          ? { subjectCode: subject }
          : {}),
      ...(mode === "TIMED" ? { timeLimitMinutes: effectiveMinutes } : {}),
    };
    create.mutate(req, {
      onSuccess: (state) => {
        const meta: PracticeMeta = {
          label:
            type === "TOPIC"
              ? `Theo chuyên đề: ${selectedNames.slice(0, 2).join(", ")}${selectedNames.length > 2 ? ` +${selectedNames.length - 2}` : ""}`
              : "Ôn sổ câu sai",
          type,
          subjectCode: subject ?? undefined,
          topicIds: type === "TOPIC" ? topicIds : undefined,
          abilityBefore: snapshotAbilities(abilities.data, type === "TOPIC" ? topicIds : null, byId),
          wrongBookBefore: overview.data
            ? { active: overview.data.wrongBookActive, mastered: overview.data.wrongBookMastered }
            : undefined,
        };
        savePracticeMeta(state.practiceId, meta);
        if (state.questionCount < count)
          toast.info(`Chỉ có ${state.questionCount} câu phù hợp, lượt luyện gồm ${state.questionCount} câu`);
        router.push(`/luyen-tap/${state.practiceId}`);
      },
      onError: (e) => {
        if (!isApiError(e)) return setError({ message: "Không tạo được lượt luyện tập, vui lòng thử lại." });
        setError({
          message: e.message,
          hint:
            e.code === PracticeErrorCode.NO_QUESTIONS
              ? difficulties.length < DIFFS.length
                ? "Thử bỏ bớt bộ lọc mức độ hoặc chọn thêm chuyên đề."
                : "Thử chọn chuyên đề khác hoặc chuyên đề cha rộng hơn."
              : e.code === PracticeErrorCode.WRONG_BOOK_EMPTY
                ? "Làm thêm vài lượt luyện theo chuyên đề, câu sai sẽ tự vào sổ."
                : undefined,
        });
      },
    });
  };

  let step = 0;
  const no = () => ++step;

  return (
    <>
      <nav aria-label="Đường dẫn" className="text-muted-foreground mb-2 text-[13px]">
        <Link href="/luyen-tap" className="hover:underline">
          Luyện tập
        </Link>{" "}
        › <span aria-current="page">Tạo lượt luyện tập mới</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Tạo lượt luyện tập</h1>
      <p className="text-foreground/75 mt-2 mb-6 text-[15px]">
        Tùy chỉnh nội dung, độ khó và chế độ làm bài phù hợp với mục tiêu ôn tập của bạn.
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5 pb-24 lg:pb-0">
          <Section no={no()} title="Loại luyện tập">
            <div role="radiogroup" aria-label="Loại luyện tập" className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                active={type === "TOPIC"}
                onClick={() => {
                  setType("TOPIC");
                  setError(null);
                  if (!subject) setSubject("MATH");
                }}
                icon={Shapes}
                title="Theo chuyên đề"
                description="Chọn môn học và các chuyên đề kiến thức cụ thể để rèn luyện."
              />
              <ChoiceCard
                active={type === "WRONG_BOOK"}
                onClick={() => {
                  setType("WRONG_BOOK");
                  setError(null);
                }}
                icon={BookmarkX}
                title="Từ sổ câu sai"
                description="Ôn lại các câu hỏi bạn đã làm sai trước đây để khắc phục lỗ hổng."
              />
            </div>
          </Section>

          <Section no={no()} title="Chọn môn" hint={type === "WRONG_BOOK" ? "Tùy chọn" : undefined}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Môn học">
              {type === "WRONG_BOOK" && (
                <SubjectPill active={subject == null} onClick={() => setSubject(null)}>
                  Tất cả môn
                </SubjectPill>
              )}
              {SUBJECT_CODES.map((code) => (
                <SubjectPill
                  key={code}
                  active={subject === code}
                  onClick={() => {
                    if (subject !== code) setTopicIds([]);
                    setSubject(code);
                    setError(null);
                  }}
                >
                  {subjectShort(code)}
                </SubjectPill>
              ))}
            </div>
            {type === "WRONG_BOOK" && (
              <p className="text-muted-foreground mt-3 text-sm">
                Câu sai nhiều lần, chưa ôn lại sẽ được ưu tiên.
              </p>
            )}
          </Section>

          {type === "TOPIC" && (
            <Section
              no={no()}
              title="Cây chuyên đề"
              hint={`Chọn một hoặc nhiều chuyên đề · ${topicIds.length}/${MAX_TOPICS}`}
            >
              {tree.isPending || !subject ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : nodes.length === 0 ? (
                <p className="text-muted-foreground text-sm">Môn này chưa có chuyên đề.</p>
              ) : (
                <ul className="space-y-2">
                  {nodes.map((n) => (
                    <TopicCard
                      key={n.id}
                      node={n}
                      selected={topicIds}
                      covered={isCovered}
                      onToggle={toggleTopic}
                      abilityOf={abilityOf}
                      full={topicIds.length >= MAX_TOPICS}
                    />
                  ))}
                </ul>
              )}
            </Section>
          )}

          {type === "TOPIC" && (
            <Section no={no()} title="Mức độ" hint="Mặc định tất cả">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Mức độ">
                {DIFFS.map((d) => {
                  const on = difficulties.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setError(null);
                        setDifficulties((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d]));
                      }}
                      className={cn(
                        "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
                        on
                          ? "bg-primary text-white"
                          : "bg-primary-soft/60 text-foreground/80 hover:bg-primary-soft",
                      )}
                    >
                      {DIFFICULTY_LABEL[d]}
                    </button>
                  );
                })}
              </div>
            </Section>
          )}

          <Section no={no()} title="Số câu">
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-56 flex-1">
                <input
                  type="range"
                  min={COUNT_MIN}
                  max={COUNT_MAX}
                  value={Math.max(COUNT_MIN, count)}
                  onChange={(e) => setCount(Number(e.target.value))}
                  aria-label="Số câu"
                  className="accent-primary w-full"
                />
                <div className="text-muted-foreground mt-1 flex justify-between text-xs">
                  <span>{COUNT_MIN} câu</span>
                  <span>25 câu</span>
                  <span>{COUNT_MAX} câu</span>
                </div>
              </div>
              <input
                type="number"
                min={1}
                max={COUNT_MAX}
                value={count}
                aria-label="Nhập số câu"
                onChange={(e) => setCount(Math.min(COUNT_MAX, Math.max(1, Number(e.target.value) || 1)))}
                className="bg-primary-soft/50 text-primary focus-visible:ring-primary/30 h-12 w-20 rounded-xl text-center text-xl font-semibold focus-visible:ring-2 focus-visible:outline-none"
              />
              <div className="flex gap-1.5">
                {[10, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    aria-pressed={count === n}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-semibold",
                      count === n ? "bg-primary-soft text-primary" : "bg-muted hover:bg-primary-soft/60",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </Section>

          <Section no={no()} title="Chế độ">
            <div role="radiogroup" aria-label="Chế độ" className="space-y-3">
              <ChoiceCard
                active={mode === "LEARN"}
                onClick={() => setMode("LEARN")}
                icon={Lightbulb}
                title="Học — xem đáp án và lời giải ngay sau mỗi câu"
                description="Phù hợp để hiểu sâu bản chất và ghi nhớ phương pháp giải ngay lập tức."
                badge={
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Gợi ý cho chuyên đề Yếu
                  </span>
                }
              />
              <ChoiceCard
                active={mode === "TIMED"}
                onClick={() => setMode("TIMED")}
                icon={Timer}
                title="Tính giờ — làm như thi, xem đáp án khi nộp"
                description="Rèn luyện áp lực thời gian và kỹ năng phân bổ tốc độ làm bài."
              >
                {mode === "TIMED" && (
                  <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    Thời gian (phút)
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={effectiveMinutes}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setMinutes(Math.min(180, Math.max(1, Number(e.target.value) || 1)))}
                      className="bg-card h-9 w-20 rounded-lg border px-2 text-center font-semibold"
                    />
                    <span className="text-muted-foreground text-xs">Chuẩn HSA khoảng 1–1,5 phút/câu</span>
                  </label>
                )}
              </ChoiceCard>
            </div>
          </Section>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm">
              <p className="flex items-start gap-2 font-medium text-red-700">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {error.message}
              </p>
              {error.hint && <p className="mt-1 pl-6 text-red-700/80">{error.hint}</p>}
            </div>
          )}

          <div className="bg-background/95 fixed inset-x-0 bottom-16 z-20 border-t p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <Button size="lg" className="h-14 w-full text-lg" onClick={submit} disabled={create.isPending}>
              {create.isPending ? "Đang tạo lượt…" : "Bắt đầu luyện tập"} <ArrowRight />
            </Button>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          {reason && (
            <div className="bg-primary-soft flex items-start gap-3 rounded-2xl p-4">
              <span className="bg-primary flex size-9 shrink-0 items-center justify-center rounded-full text-white">
                <Sparkles className="size-4" aria-hidden />
              </span>
              <div className="text-sm">
                <p className="font-semibold">Gợi ý thông minh</p>
                <p className="text-primary mt-0.5">Được gợi ý vì: {reason}</p>
              </div>
            </div>
          )}
          <Card className="rounded-2xl p-5">
            <h2 className="flex items-center justify-between text-lg font-bold">
              Tóm tắt lượt luyện <ClipboardList className="text-primary size-5" aria-hidden />
            </h2>
            <p className="bg-primary-soft/50 mt-3 rounded-xl px-4 py-3 text-[15px] leading-relaxed">
              {type === "TOPIC" && topicIds.length === 0 ? `${subjectLabel} · chưa chọn chuyên đề` : label}
              {type === "TOPIC" && childCount > 0 ? ` (gồm ${childCount} chuyên đề con)` : ""} · {count} câu ·{" "}
              {mode === "LEARN" ? "Chế độ Học" : `Tính giờ ${effectiveMinutes} phút`}
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Môn học">{subject ? SUBJECT_META[subject].short : "Tất cả môn"}</Row>
              {type === "TOPIC" && (
                <Row label="Mức độ">
                  {difficulties.length === DIFFS.length
                    ? "Tất cả"
                    : difficulties.map((d) => DIFFICULTY_LABEL[d]).join(", ") || "—"}
                </Row>
              )}
              <Row label="Số lượng câu hỏi">{count} câu</Row>
              <Row label="Chế độ làm bài">
                <span className="text-primary">{mode === "LEARN" ? "Chế độ Học" : "Tính giờ"}</span>
              </Row>
            </dl>
          </Card>
        </aside>
      </div>
    </>
  );
}

function snapshotAbilities(
  list: Ability[] | undefined,
  topicIds: number[] | null,
  byId: Map<number, { node: TopicNode; parent: TopicNode | null }>,
): PracticeMeta["abilityBefore"] {
  if (!list || !topicIds) return undefined;
  const scope = new Set<number>();
  topicIds.forEach((id) => {
    scope.add(id);
    walk(byId.get(id)?.node.children ?? [], (n) => scope.add(n.id));
  });
  const out: NonNullable<PracticeMeta["abilityBefore"]> = {};
  list
    .filter((a) => scope.has(a.topicId))
    .forEach((a) => (out[a.topicId] = { name: a.topicName ?? `#${a.topicId}`, level: a.masteryLevel }));
  return out;
}

function Section({
  no,
  title,
  hint,
  children,
}: {
  no: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="bg-primary-soft text-primary flex size-6 items-center justify-center rounded-full text-xs font-semibold">
          {no}
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
        {hint && <span className="text-muted-foreground ml-auto text-xs">{hint}</span>}
      </div>
      {children}
    </Card>
  );
}

function ChoiceCard({
  active,
  onClick,
  icon: Icon,
  title,
  description,
  badge,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div
      role="radio"
      aria-checked={active}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "focus-visible:ring-primary/40 flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none",
        active
          ? "border-primary bg-primary-soft/40"
          : "bg-primary-soft/20 hover:bg-primary-soft/40 border-transparent",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          active ? "bg-primary text-white" : "bg-primary-soft text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {title}
          {badge}
        </p>
        <p className="text-muted-foreground mt-1 text-[13px]">{description}</p>
        {children}
      </div>
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full border",
          active ? "border-primary bg-primary text-white" : "border-slate-300",
        )}
        aria-hidden
      >
        {active && <Check className="size-3" />}
      </span>
    </div>
  );
}

function SubjectPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
        active ? "bg-primary text-white" : "bg-primary-soft/50 text-foreground/80 hover:bg-primary-soft",
      )}
    >
      {children}
    </button>
  );
}

function TopicCard({
  node,
  selected,
  covered,
  onToggle,
  abilityOf,
  full,
}: {
  node: TopicNode;
  selected: number[];
  covered: (id: number) => boolean;
  onToggle: (id: number) => void;
  abilityOf: (id: number) => Ability | undefined;
  full: boolean;
}) {
  const [open, setOpen] = React.useState(() => {
    let hit = false;
    walk(node.children ?? [], (n) => (hit ||= selected.includes(n.id)));
    return hit;
  });
  const checked = selected.includes(node.id);
  const ability = abilityOf(node.id);
  const kids = node.children ?? [];
  return (
    <li className={cn("rounded-xl", checked ? "bg-primary-soft/50" : "bg-primary-soft/20")}>
      <div className="flex items-start gap-3 p-4">
        <input
          type="checkbox"
          checked={checked}
          disabled={!checked && full}
          onChange={() => onToggle(node.id)}
          aria-label={`Chọn ${node.name}`}
          className="accent-primary mt-0.5 size-5 shrink-0 cursor-pointer"
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            {node.name}
            {ability && <MasteryChip level={ability.masteryLevel} className="ml-auto" />}
          </p>
          {kids.length > 0 && (
            <p className="text-muted-foreground mt-1 text-xs">
              {checked ? "Bao gồm cả các chuyên đề con: " : ""}
              {kids.map((k) => k.name).join(", ")}
            </p>
          )}
        </div>
        {kids.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? `Thu gọn ${node.name}` : `Mở các chuyên đề con của ${node.name}`}
            onClick={() => setOpen((v) => !v)}
            className="text-muted-foreground rounded p-1 hover:bg-white/60"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>
      {open && kids.length > 0 && (
        <SubTree nodes={kids} depth={1} {...{ selected, covered, onToggle, abilityOf, full }} />
      )}
    </li>
  );
}

function SubTree({
  nodes,
  depth,
  selected,
  covered,
  onToggle,
  abilityOf,
  full,
}: {
  nodes: TopicNode[];
  depth: number;
  selected: number[];
  covered: (id: number) => boolean;
  onToggle: (id: number) => void;
  abilityOf: (id: number) => Ability | undefined;
  full: boolean;
}) {
  return (
    <ul className="space-y-0.5 pb-3" style={{ paddingLeft: 16 + depth * 20 }}>
      {nodes.map((n) => {
        const inherited = covered(n.id);
        const checked = inherited || selected.includes(n.id);
        const ability = abilityOf(n.id);
        return (
          <li key={n.id}>
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-white/60",
                inherited && "cursor-default opacity-70",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={inherited || (!checked && full)}
                onChange={() => onToggle(n.id)}
                className="accent-primary size-4 shrink-0"
              />
              <span className="flex-1">{n.name}</span>
              {ability && <MasteryChip level={ability.masteryLevel} compact />}
            </label>
            {(n.children ?? []).length > 0 && (
              <SubTree
                nodes={n.children}
                depth={depth + 1}
                {...{ selected, covered, onToggle, abilityOf, full }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}
