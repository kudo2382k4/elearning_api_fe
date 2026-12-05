"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Eye, EyeOff, LoaderCircle, Pencil, Plus, Search, Sparkles, Wand2 } from "lucide-react";
import { ComposeLessonDialog } from "@/features/lesson-ai/components/compose-lesson-dialog";
import {
  CoverageBar,
  LessonAiBadge,
  useTopicLessonStatus,
} from "@/features/lesson-ai/components/lesson-ai-ui";
import { NormalizeDialog } from "@/features/lesson-ai/components/normalize-dialog";
import { toast } from "sonner";
import { AdminPageHeader, ConfirmDialog, FormRow, Switch, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import {
  useAdminLessons,
  useAdminSubjects,
  useAdminTopicTree,
  useCreateLesson,
  useSaveTopic,
  useUpdateSubject,
} from "../../api/admin";
import { findPath, flattenTree } from "../../api";
import type { Subject, TopicNode } from "../../types";
import { TopicFormDialog, type TopicDialogState } from "./topic-form-dialog";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
const weightFmt = (w: number | null) => (w == null ? null : String(w).replace(".", ","));

/** C1: mon hoc (240px) · cay chuyen de (flex) · bai hoc (360px). Chon mon / chuyen de luu tren URL. */
export function KnowledgeAdmin() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const subjects = useAdminSubjects();
  const code = sp.get("mon") ?? subjects.data?.[0]?.code ?? null;
  const topicId = Number(sp.get("cd")) || null;
  const subject = subjects.data?.find((s) => s.code === code) ?? null;
  const tree = useAdminTopicTree(code);

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const topics = tree.data?.topics ?? [];
  const selected = topicId ? (flattenTree(topics).find((t) => t.id === topicId) ?? null) : null;

  return (
    <>
      <AdminPageHeader crumbs={[{ label: "Quản trị" }, { label: "Kiến thức" }]} title="Kiến thức" />
      <CoverageBar subjectId={subject?.id ?? null} subjectName={subject?.name} />
      <div className="grid h-[calc(100dvh-210px)] min-h-[520px] grid-cols-[240px_minmax(0,1fr)_340px] overflow-hidden rounded-lg border border-slate-200 bg-white xl:grid-cols-[240px_minmax(0,1fr)_360px]">
        <SubjectColumn
          subjects={subjects.data}
          loading={subjects.isPending}
          activeCode={code}
          onSelect={(c) => setParams({ mon: c, cd: null })}
        />
        <TopicColumn
          subject={subject}
          topics={topics}
          loading={tree.isPending}
          selectedId={topicId}
          onSelect={(id) => setParams({ cd: String(id) })}
        />
        <LessonColumn
          topic={selected}
          path={selected ? (findPath(topics, selected.id) ?? []) : []}
          subject={subject}
        />
      </div>
    </>
  );
}

// ---------------- Cot 1: mon hoc ----------------

function SubjectColumn({
  subjects,
  loading,
  activeCode,
  onSelect,
}: {
  subjects?: Subject[];
  loading: boolean;
  activeCode: string | null;
  onSelect: (code: string) => void;
}) {
  const update = useUpdateSubject();
  const [editing, setEditing] = React.useState<Subject | null>(null);

  const toggle = (s: Subject) =>
    update.mutate(
      { id: s.id, body: { name: s.name, displayOrder: s.displayOrder, isActive: !s.isActive } },
      {
        onSuccess: () => toast.success(`${s.isActive ? "Đã ẩn" : "Đã hiện"} môn ${s.name}`),
        onError: (e) => toast.error(isApiError(e) ? e.message : "Không cập nhật được môn học"),
      },
    );

  return (
    <section aria-labelledby="col-subjects" className="flex min-h-0 flex-col border-r border-slate-200">
      <h2
        id="col-subjects"
        className="border-b border-slate-200 px-4 py-3 text-[13px] font-semibold tracking-wide text-slate-600 uppercase"
      >
        Môn học
      </h2>
      <ul className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading &&
          Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="p-1">
              <Skeleton className="h-11" />
            </li>
          ))}
        {subjects?.map((s) => {
          const active = s.code === activeCode;
          return (
            <li key={s.id}>
              <div
                className={cn(
                  "group flex items-center gap-2 rounded-md px-2.5 py-2",
                  active ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(s.code)}
                  aria-current={active ? "true" : undefined}
                  className="min-w-0 flex-1 text-left"
                >
                  <span
                    className={cn(
                      "block truncate text-[13.5px] font-medium",
                      !s.isActive && "text-slate-400",
                      active && "text-primary",
                    )}
                  >
                    {s.name}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    Phần {s.examPart}
                    {!s.isActive && (
                      <span className="rounded bg-slate-200 px-1 text-[10px] font-semibold text-slate-600">
                        Đang ẩn
                      </span>
                    )}
                  </span>
                </button>
                <Switch
                  size="sm"
                  checked={s.isActive}
                  onCheckedChange={() => toggle(s)}
                  label={`Hiển thị môn ${s.name}`}
                />
                <button
                  type="button"
                  aria-label={`Sửa môn ${s.name}`}
                  onClick={() => setEditing(s)}
                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800"
                >
                  <Pencil className="size-3.5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500">
        Cố định 8 môn theo đề thi — không thêm / xóa.
      </p>
      <SubjectDialog subject={editing} onClose={() => setEditing(null)} />
    </section>
  );
}

function SubjectDialog({ subject, onClose }: { subject: Subject | null; onClose: () => void }) {
  return (
    <Dialog open={!!subject} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[420px] rounded-xl p-5">
        {subject && <SubjectForm key={subject.id} subject={subject} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SubjectForm({ subject, onClose }: { subject: Subject; onClose: () => void }) {
  const update = useUpdateSubject();
  const [name, setName] = React.useState(subject.name);
  const [order, setOrder] = React.useState(String(subject.displayOrder));
  const [active, setActive] = React.useState(subject.isActive);
  const [error, setError] = React.useState<string | null>(null);
  return (
    <>
      <DialogTitle className="text-lg">Sửa môn học</DialogTitle>
      <DialogDescription className="mt-1 text-[13px]">
        Mã môn {subject.code} · Phần {subject.examPart}
      </DialogDescription>
      <form
        className="mt-4 space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return setError("Tên môn học không được để trống");
          if (!order) return setError("Thứ tự hiển thị không được để trống");
          update.mutate(
            { id: subject.id, body: { name: name.trim(), displayOrder: Number(order), isActive: active } },
            {
              onSuccess: () => (toast.success("Đã lưu môn học"), onClose()),
              onError: (err) => setError(isApiError(err) ? err.message : "Không lưu được"),
            },
          );
        }}
      >
        <FormRow id="subject-name" label="Tên môn" required error={error}>
          <TextInput
            id="subject-name"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </FormRow>
        <FormRow id="subject-order" label="Thứ tự hiển thị">
          <TextInput
            id="subject-order"
            inputMode="numeric"
            value={order}
            onChange={(e) => setOrder(e.target.value.replace(/\D/g, ""))}
          />
        </FormRow>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch checked={active} onCheckedChange={setActive} label="Hiển thị" /> Hiển thị với học sinh
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" className="h-9" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" size="sm" className="h-9" disabled={update.isPending}>
            Lưu
          </Button>
        </div>
      </form>
    </>
  );
}

// ---------------- Cot 2: cay chuyen de ----------------

function TopicColumn({
  subject,
  topics,
  loading,
  selectedId,
  onSelect,
}: {
  subject: Subject | null;
  topics: TopicNode[];
  loading: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const [filter, setFilter] = React.useState("");
  const [showHidden, setShowHidden] = React.useState(true);
  const [dialog, setDialog] = React.useState<TopicDialogState>(null);
  const [hideConfirm, setHideConfirm] = React.useState<TopicNode | null>(null);
  const [collapsed, setCollapsed] = React.useState<Set<number>>(new Set());
  const save = useSaveTopic();

  const setActive = (n: TopicNode, isActive: boolean) =>
    save.mutate(
      {
        mode: "update",
        id: n.id,
        body: {
          name: n.name,
          grade: n.grade,
          displayOrder: n.displayOrder,
          examWeight: n.examWeight,
          isActive,
        },
      },
      {
        onSuccess: () => {
          toast.success(`${isActive ? "Đã hiện" : "Đã ẩn"} “${n.name}”`);
          setHideConfirm(null);
        },
        onError: (e) => toast.error(isApiError(e) ? e.message : "Không cập nhật được chuyên đề"),
      },
    );

  const needle = fold(filter.trim());
  const visible = (n: TopicNode): boolean =>
    (showHidden || n.isActive) && (!needle || fold(n.name).includes(needle) || n.children.some(visible));

  const renderNodes = (nodes: TopicNode[]): React.ReactNode =>
    nodes.filter(visible).map((n) => {
      const open = !!needle || !collapsed.has(n.id);
      const hasKids = n.children.some(visible);
      return (
        <li
          key={n.id}
          role="treeitem"
          aria-expanded={hasKids ? open : undefined}
          aria-selected={selectedId === n.id}
        >
          <div
            className={cn(
              "group flex items-center gap-1.5 rounded-md py-1.5 pr-2 hover:bg-slate-50",
              selectedId === n.id && "bg-blue-50 ring-1 ring-blue-200 hover:bg-blue-50",
            )}
            style={{ paddingLeft: 8 + (n.level - 1) * 20 }}
          >
            <button
              type="button"
              aria-label={open ? `Thu gọn ${n.name}` : `Mở ${n.name}`}
              onClick={() =>
                setCollapsed((c) => {
                  const next = new Set(c);
                  if (next.has(n.id)) next.delete(n.id);
                  else next.add(n.id);
                  return next;
                })
              }
              className={cn("rounded p-0.5 text-slate-400 hover:bg-slate-200", !hasKids && "invisible")}
            >
              <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
            </button>
            <button
              type="button"
              onClick={() => onSelect(n.id)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <span
                className={cn(
                  "truncate text-[13.5px]",
                  n.level === 1 && "font-semibold",
                  !n.isActive && "text-slate-400 line-through decoration-slate-300",
                )}
              >
                {n.name}
              </span>
              {n.grade && (
                <span className="shrink-0 rounded bg-slate-100 px-1.5 text-[11px] text-slate-600">
                  Lớp {n.grade}
                </span>
              )}
              {n.examWeight != null && (
                <span className="shrink-0 rounded bg-amber-50 px-1.5 text-[11px] text-amber-800">
                  Trọng số {weightFmt(n.examWeight)}
                </span>
              )}
              {!n.isActive && (
                <span className="shrink-0 rounded bg-slate-200 px-1.5 text-[10px] font-semibold text-slate-600 uppercase">
                  Ẩn
                </span>
              )}
            </button>
            <span className="flex shrink-0 items-center gap-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
              {n.level < 3 && subject && (
                <IconBtn
                  label={`Thêm chuyên đề con vào ${n.name}`}
                  onClick={() => setDialog({ mode: "create", subject, parent: n })}
                >
                  <Plus className="size-3.5" /> Con
                </IconBtn>
              )}
              {subject && (
                <IconBtn
                  label={`Sửa ${n.name}`}
                  onClick={() => setDialog({ mode: "edit", subject, node: n })}
                >
                  <Pencil className="size-3.5" />
                </IconBtn>
              )}
              <IconBtn
                label={n.isActive ? `Ẩn ${n.name}` : `Hiện ${n.name}`}
                onClick={() =>
                  n.isActive && n.children.length ? setHideConfirm(n) : setActive(n, !n.isActive)
                }
              >
                {n.isActive ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </IconBtn>
            </span>
          </div>
          {hasKids && open && <ul role="group">{renderNodes(n.children)}</ul>}
        </li>
      );
    });

  const descendantCount = hideConfirm ? flattenTree(hideConfirm.children).length : 0;

  return (
    <section aria-labelledby="col-topics" className="flex min-h-0 flex-col border-r border-slate-200">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
        <h2 id="col-topics" className="mr-auto text-[15px] font-semibold text-slate-900">
          {subject?.name ?? "…"}{" "}
          <span className="text-[13px] font-normal text-slate-500">· cây chuyên đề</span>
        </h2>
        <div className="relative w-48">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
          <TextInput
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Lọc tên"
            aria-label="Lọc tên chuyên đề"
            className="h-8 pl-7 text-[13px]"
          />
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <Switch
            size="sm"
            checked={showHidden}
            onCheckedChange={setShowHidden}
            label="Hiện chuyên đề đã ẩn"
          />{" "}
          Hiện đã ẩn
        </label>
        <Button
          size="sm"
          className="h-8"
          disabled={!subject}
          onClick={() => subject && setDialog({ mode: "create", subject, parent: null })}
        >
          <Plus /> Chuyên đề tầng 1
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Môn này chưa có chuyên đề. Bấm “Chuyên đề tầng 1” để bắt đầu.
          </p>
        ) : (
          <ul role="tree" aria-label={`Cây chuyên đề ${subject?.name ?? ""}`}>
            {renderNodes(topics)}
          </ul>
        )}
      </div>
      <TopicFormDialog state={dialog} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={!!hideConfirm}
        onOpenChange={(v) => !v && setHideConfirm(null)}
        title={`Ẩn “${hideConfirm?.name ?? ""}”?`}
        description={`Ẩn “${hideConfirm?.name ?? ""}” sẽ ẩn cả ${descendantCount} chuyên đề con và các bài học bên trong với học sinh.`}
        confirmLabel="Ẩn chuyên đề"
        destructive
        pending={save.isPending}
        onConfirm={() => hideConfirm && setActive(hideConfirm, false)}
      />
    </section>
  );
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="focus-visible:ring-primary/40 flex items-center gap-0.5 rounded px-1.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

// ---------------- Cot 3: bai hoc ----------------

function LessonColumn({
  topic,
  path,
  subject,
}: {
  topic: TopicNode | null;
  path: TopicNode[];
  subject: Subject | null;
}) {
  const lessons = useAdminLessons(topic?.id);
  const create = useCreateLesson();
  const router = useRouter();
  const ai = useTopicLessonStatus(topic?.id);
  const [composing, setComposing] = React.useState(false);
  const [normalizing, setNormalizing] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  return (
    <section aria-labelledby="col-lessons" className="flex min-h-0 flex-col bg-slate-50/50">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <h2 id="col-lessons" className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">
            Bài học
          </h2>
          {topic && (
            <p className="truncate text-xs text-slate-500" title={path.map((p) => p.name).join(" › ")}>
              {topic.name}
            </p>
          )}
        </div>
        <Button
          size="sm"
          className="h-8"
          disabled={!topic}
          onClick={() => (setTitle(""), setError(null), setCreating(true))}
        >
          <Plus /> Bài học
        </Button>
      </div>
      {topic && subject && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2">
          <Button
            size="sm"
            className="h-8 flex-1 bg-[#7C3AED] hover:bg-[#6D28D9]"
            onClick={() => setComposing(true)}
          >
            <Sparkles /> Soạn bằng AI
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-8 border-violet-200 text-[#7C3AED] hover:bg-violet-50"
            title="Chuẩn hóa tất cả bài chưa chuẩn khung của chuyên đề"
            disabled={!lessons.data?.some((l) => !l.templateVersion)}
            onClick={() => setNormalizing(true)}
          >
            <Wand2 /> Chuẩn hóa tất cả
          </Button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!topic ? (
          <p className="px-4 py-10 text-center text-[13px] text-slate-500">
            Chọn một chuyên đề để xem bài học.
          </p>
        ) : lessons.isPending ? (
          <div className="space-y-2 p-1">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : !lessons.data?.length && !ai.newDrafts.length && !ai.newJobs.length ? (
          <p className="px-4 py-10 text-center text-[13px] text-slate-500">Chuyên đề chưa có bài học.</p>
        ) : (
          <ol className="space-y-1.5">
            {ai.newJobs.map((j) => (
              <li key={`job-${j.id}`}>
                <Link
                  href={`/admin/kien-thuc/ban-nhap/moi?job=${j.id}`}
                  className="flex items-center gap-2.5 rounded-md border border-dashed border-violet-300 bg-[#F5F3FF] px-3 py-2.5 text-[13px] text-[#6D28D9]"
                >
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  <span className="flex-1">
                    AI đang soạn bài mới… ({j.progressDone}/{j.progressTotal || 7} bước)
                  </span>
                </Link>
              </li>
            ))}
            {ai.newDrafts.map((d) => (
              <li key={`draft-${d.id}`}>
                <Link
                  href={`/admin/kien-thuc/ban-nhap/${d.id}`}
                  className="flex items-start gap-2.5 rounded-md border border-violet-200 bg-[#F5F3FF] px-3 py-2.5 hover:border-violet-400"
                >
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-[#7C3AED]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[13.5px] font-medium text-slate-900">{d.title}</span>
                    <span className="mt-0.5 block text-xs text-[#6D28D9]">
                      Bản nháp AI · đã giữ {d.keptCount}/{d.reviewCount} khối
                      {d.redWarnings > 0 && (
                        <span className="text-red-600"> · {d.redWarnings} cảnh báo đỏ</span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            {ai.failedJobs
              .filter((j) => j.lessonId == null)
              .slice(0, 1)
              .map((j) => (
                <li key={`fail-${j.id}`}>
                  <Link
                    href={`/admin/kien-thuc/ban-nhap/moi?job=${j.id}`}
                    className="block rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  >
                    Lần soạn bằng AI gần nhất bị lỗi — xem chi tiết
                  </Link>
                </li>
              ))}
            {(lessons.data ?? []).map((l) => (
              <li key={l.id}>
                <Link
                  href={`/admin/kien-thuc/bai-hoc/${l.id}`}
                  className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-white px-3 py-2.5 hover:border-blue-300 hover:shadow-sm"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-semibold text-slate-600 tabular-nums">
                    {l.displayOrder}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "line-clamp-2 text-[13.5px] font-medium",
                        !l.isActive && "text-slate-400",
                      )}
                    >
                      {l.title}
                    </span>
                    {l.summary && (
                      <span className="mt-0.5 line-clamp-1 text-xs text-slate-500">{l.summary}</span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {!l.isActive && (
                      <span className="rounded bg-slate-200 px-1.5 text-[10px] font-semibold text-slate-600 uppercase">
                        Ẩn
                      </span>
                    )}
                    <LessonAiBadge state={ai.of(l.id, l.templateVersion)} compact />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>

      {topic && subject && (
        <>
          <ComposeLessonDialog
            open={composing}
            onOpenChange={setComposing}
            subjectId={subject.id}
            topic={{
              id: topic.id,
              name: topic.name,
              path: [subject.name, ...path.map((p) => p.name)].join(" › "),
              grade: [...path].reverse().find((p) => p.grade != null)?.grade ?? null,
            }}
          />
          <NormalizeDialog
            open={normalizing}
            onOpenChange={setNormalizing}
            target={{ kind: "topic", id: topic.id, title: topic.name }}
          />
        </>
      )}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-[440px] rounded-xl p-5">
          <DialogTitle className="text-lg">Thêm bài học</DialogTitle>
          <DialogDescription className="mt-1 text-[13px]">
            {subject?.name} › {path.map((p) => p.name).join(" › ")}
          </DialogDescription>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return setError("Tiêu đề bài học không được để trống");
              create.mutate(
                { topicId: topic!.id, title: title.trim() },
                {
                  onSuccess: (l) => {
                    toast.success("Đã tạo bài học");
                    router.push(`/admin/kien-thuc/bai-hoc/${l.id}`);
                  },
                  onError: (err) => setError(isApiError(err) ? err.message : "Không tạo được bài học"),
                },
              );
            }}
          >
            <FormRow id="lesson-title" label="Tiêu đề bài học" required error={error}>
              <TextInput
                id="lesson-title"
                autoFocus
                maxLength={255}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormRow>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9"
                onClick={() => setCreating(false)}
              >
                Hủy
              </Button>
              <Button type="submit" size="sm" className="h-9" disabled={create.isPending}>
                Tạo và soạn nội dung
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
