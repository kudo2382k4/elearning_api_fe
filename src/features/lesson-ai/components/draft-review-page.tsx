"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  ExternalLink,
  FileText,
  GitCompare,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  Chip,
  ConfirmDialog,
  FormRow,
  SmallSelect,
  TextArea,
  TextInput,
} from "@/components/admin/admin-ui";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { EmptyState } from "@/components/common/empty-state";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatUsd, isActive } from "@/features/aigen/config";
import { JobStatusBadge } from "@/features/aigen/components/ai-ui";
import { LEVEL_LABEL } from "@/features/content/lesson-sections";
import {
  SectionBlock,
  SectionHeading,
  type SectionBlockKey,
} from "@/features/content/components/lesson-sections";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import {
  errorMessage,
  useCancelLessonJob,
  useDocumentFileUrl,
  useDraftAction,
  useDraftSources,
  useLessonDraft,
  useLessonJob,
  useQuickCheckCandidates,
  useRegenerateSection,
  useRetryLessonJob,
  useReviewSection,
  useUpdateDraftTitle,
  useUpdateQuickCheck,
  useUpdateSection,
  useUploadImage,
} from "../api";
import { allWarnings, emptyItem, hasRed, needsReview, reviewProgress, toInput } from "../config";
import type { DraftItem, DraftSection, DraftSource, LessonDraft, SectionItemInput } from "../types";
import { AI_PURPLE, AI_SOFT, LessonJobSteps, WarningList } from "./lesson-ai-ui";

type Focus = { doc: number; page: number; quote: string } | null;

/** /admin/kien-thuc/ban-nhap/[draftId] — "moi?job=ID" hien tien do job roi chuyen sang ban nhap khi xong. */
export function DraftReviewScreen() {
  const { draftId } = useParams<{ draftId: string }>();
  const sp = useSearchParams();
  if (draftId === "moi") return <JobWaiting jobId={Number(sp.get("job")) || null} />;
  return <DraftLoader id={Number(draftId) || null} />;
}

// ---------------- cho job ----------------

function JobWaiting({ jobId }: { jobId: number | null }) {
  const router = useRouter();
  const job = useLessonJob(jobId);
  const cancel = useCancelLessonJob();
  const retry = useRetryLessonJob();
  const j = job.data;
  React.useEffect(() => {
    if (j?.status === "DONE" && j.draftId) router.replace(`/admin/kien-thuc/ban-nhap/${j.draftId}`);
  }, [j?.status, j?.draftId, router]);

  if (!jobId || job.isError) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Không tìm thấy yêu cầu soạn bài"
        action={
          <Button asChild>
            <Link href="/admin/kien-thuc">Về Kiến thức</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="pb-8">
      <AdminPageHeader
        crumbs={[{ label: "Kiến thức", href: "/admin/kien-thuc" }, { label: "Soạn bằng AI" }]}
        title={j?.mode === "NORMALIZE" ? "AI đang chuẩn hóa bài học" : "AI đang soạn bài"}
      />
      <div className="mx-auto mt-6 max-w-[560px] rounded-xl border border-violet-100 bg-white p-6 shadow-sm">
        {!j ? (
          <Skeleton className="h-48" />
        ) : (
          <>
            <div className="mb-5 flex items-center gap-3">
              <span className={cn("flex size-10 items-center justify-center rounded-xl", AI_SOFT, AI_PURPLE)}>
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {j.documents.length
                    ? j.documents.map((d) => d.title).join(", ")
                    : j.mode === "NORMALIZE"
                      ? `Bài #${j.lessonId}`
                      : "Bài mới"}
                </p>
                <p className="text-[13px] text-slate-500">
                  Thường mất 1–3 phút · ước tính {formatUsd(j.estimatedCostUsd)}
                </p>
              </div>
              <JobStatusBadge status={j.status} />
            </div>
            <LessonJobSteps job={j} />
            {j.status === "FAILED" && (
              <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {j.error ?? "Soạn bài không thành công"}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              {isActive(j.status) && (
                <Button variant="secondary" onClick={() => cancel.mutate(j.id)} disabled={cancel.isPending}>
                  Hủy
                </Button>
              )}
              {(j.status === "FAILED" || j.status === "CANCELLED") && (
                <Button onClick={() => retry.mutate(j.id)} disabled={retry.isPending}>
                  <RefreshCw /> Chạy lại
                </Button>
              )}
              <Button asChild variant="secondary">
                <Link href="/admin/kien-thuc">Về Kiến thức</Link>
              </Button>
            </div>
            {isActive(j.status) && (
              <p className="mt-4 text-center text-xs text-slate-500" aria-live="polite">
                Có thể rời trang — bản nháp sẽ hiện ở cột bài học khi xong.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------- ban nhap ----------------

function DraftLoader({ id }: { id: number | null }) {
  const draft = useLessonDraft(id);
  if (draft.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-96" />
        <div className="grid grid-cols-[2fr_3fr] gap-5">
          <Skeleton className="h-[70vh]" />
          <Skeleton className="h-[70vh]" />
        </div>
      </div>
    );
  }
  if (draft.isError || !draft.data) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Không tải được bản nháp"
        description={isApiError(draft.error) ? draft.error.message : undefined}
        action={
          <Button asChild>
            <Link href="/admin/kien-thuc">Về Kiến thức</Link>
          </Button>
        }
      />
    );
  }
  return <DraftReview draft={draft.data} />;
}

function DraftReview({ draft }: { draft: LessonDraft }) {
  const router = useRouter();
  const [focus, setFocus] = React.useState<Focus>(null);
  const [comparing, setComparing] = React.useState(false);
  const [confirm, setConfirm] = React.useState<null | "publish" | "discard" | "restore">(null);
  const publish = useDraftAction(draft.id, "publish");
  const discard = useDraftAction(draft.id, "discard");
  const restore = useDraftAction(draft.id, "restore");
  const open = draft.status === "READY";
  const progress = reviewProgress(draft);
  const normalize = draft.jobMode === "NORMALIZE";
  const sectionsWithContent = draft.sections;

  const runAction = (kind: "publish" | "discard" | "restore") => {
    const m = kind === "publish" ? publish : kind === "discard" ? discard : restore;
    m.mutate(undefined, {
      onSuccess: (d) => {
        setConfirm(null);
        if (kind === "publish") {
          toast.success("Đã xuất bản bài học — học sinh thấy ngay");
          if (d.publishedLessonId) router.push(`/admin/kien-thuc/bai-hoc/${d.publishedLessonId}`);
        } else if (kind === "discard") {
          toast.success("Đã bỏ bản nháp");
          router.push(`/admin/kien-thuc?cd=${draft.topicId}`);
        } else toast.success("Đã khôi phục bài cũ");
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  };

  return (
    <div className="pb-24">
      <AdminPageHeader
        crumbs={[
          { label: "Kiến thức", href: "/admin/kien-thuc" },
          ...(draft.topicName
            ? [
                {
                  label: draft.topicName,
                  href: `/admin/kien-thuc?${draft.subjectCode ? `mon=${draft.subjectCode}&` : ""}cd=${draft.topicId}`,
                },
              ]
            : []),
          { label: "Bản nháp AI" },
        ]}
        title={<TitleEditor draft={draft} />}
        actions={
          <>
            <Chip className={cn(AI_SOFT, AI_PURPLE)}>
              <Sparkles className="size-3" aria-hidden /> {normalize ? "Chuẩn hóa bài cũ" : "Bài mới"} · khung{" "}
              {draft.templateVersion}
            </Chip>
            {draft.status !== "READY" && (
              <Chip
                className={cn(
                  draft.status === "PUBLISHED"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600",
                )}
              >
                {draft.status === "PUBLISHED"
                  ? "Đã xuất bản"
                  : draft.status === "REVERTED"
                    ? "Đã khôi phục bài cũ"
                    : "Đã bỏ"}
              </Chip>
            )}
            {draft.previous && (
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setComparing(true)}>
                <GitCompare /> So sánh với bài cũ
              </Button>
            )}
            {draft.publishedLessonId && (
              <Button asChild variant="secondary" size="sm" className="h-9">
                <Link href={`/admin/kien-thuc/bai-hoc/${draft.publishedLessonId}`}>
                  <ExternalLink /> Mở bài đã xuất bản
                </Link>
              </Button>
            )}
            {draft.status === "PUBLISHED" && draft.previous && (
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setConfirm("restore")}>
                <Undo2 /> Khôi phục bài cũ
              </Button>
            )}
          </>
        }
      />
      {draft.topicPath && <p className="-mt-2 mb-3 text-[13px] text-slate-500">{draft.topicPath}</p>}
      <WarningList warnings={draft.warnings} className="mb-3" />

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-5">
        <SourcePanel draft={draft} focus={focus} />
        <div className="space-y-5">
          {sectionsWithContent.map((s) => (
            <SectionCard key={s.key} draft={draft} section={s} open={open} onFocus={setFocus} />
          ))}
        </div>
      </div>

      {open && (
        <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:left-[232px]">
          <div className="flex items-center gap-4 px-8 py-3 pr-24">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                Đã giữ{" "}
                <span className="tabular-nums">
                  {progress.done}/{progress.total}
                </span>{" "}
                khối
              </p>
              {draft.blockers.length > 0 && (
                <p className="truncate text-[12.5px] text-slate-500" title={draft.blockers.join(" · ")}>
                  {draft.blockers.join(" · ")}
                </p>
              )}
            </div>
            <Button variant="secondary" onClick={() => setConfirm("discard")}>
              <Trash2 /> Bỏ bản nháp
            </Button>
            <Button
              className="bg-[#7C3AED] hover:bg-[#6D28D9]"
              disabled={!draft.publishable || publish.isPending}
              onClick={() => setConfirm("publish")}
            >
              <Check /> Xuất bản
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm === "publish"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Xuất bản bài học?"
        description={
          normalize
            ? "Bản mới thay các học liệu chữ của bài cũ; video, PDF, link được giữ ở “Tài liệu tham khảo”. Bản cũ được lưu trong bản nháp để khôi phục khi cần."
            : "Bài mới được thêm vào cuối chuyên đề và hiện với học sinh ngay."
        }
        confirmLabel="Xuất bản"
        pending={publish.isPending}
        onConfirm={() => runAction("publish")}
      />
      <ConfirmDialog
        open={confirm === "discard"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Bỏ bản nháp này?"
        description="Bản nháp không còn sửa hay xuất bản được. Bài hiện tại (nếu có) không bị ảnh hưởng."
        confirmLabel="Bỏ bản nháp"
        destructive
        pending={discard.isPending}
        onConfirm={() => runAction("discard")}
      />
      <ConfirmDialog
        open={confirm === "restore"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Khôi phục bài cũ?"
        description="Bài trở lại nội dung trước khi chuẩn hóa (tên, tóm tắt, học liệu chữ). Video, PDF, link giữ nguyên."
        confirmLabel="Khôi phục"
        pending={restore.isPending}
        onConfirm={() => runAction("restore")}
      />
      {draft.previous && <CompareDialog open={comparing} onOpenChange={setComparing} draft={draft} />}
    </div>
  );
}

function TitleEditor({ draft }: { draft: LessonDraft }) {
  const update = useUpdateDraftTitle(draft.id);
  const [editing, setEditing] = React.useState(false);
  const [value, setValue] = React.useState(draft.title);
  if (!editing || draft.status !== "READY") {
    return (
      <span className="flex items-center gap-2">
        <span className="line-clamp-1">{draft.title}</span>
        {draft.status === "READY" && (
          <button
            type="button"
            aria-label="Đổi tên bài"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            onClick={() => (setValue(draft.title), setEditing(true))}
          >
            <Pencil className="size-4" />
          </button>
        )}
      </span>
    );
  }
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        update.mutate(value.trim(), {
          onSuccess: () => setEditing(false),
          onError: (err) => toast.error(errorMessage(err)),
        });
      }}
    >
      <TextInput
        aria-label="Tên bài"
        autoFocus
        maxLength={255}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-[420px] text-base"
      />
      <Button size="sm" className="h-9" disabled={update.isPending}>
        Lưu
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-9" onClick={() => setEditing(false)}>
        Hủy
      </Button>
    </form>
  );
}

// ---------------- cot trai: nguon ----------------

const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/** Tim doan trich trong text trang (bo qua khac biet khoang trang / hoa thuong) -> [start, end] tren text goc. */
export function locateQuote(text: string, quote: string): [number, number] | null {
  if (!quote.trim()) return null;
  const map: number[] = [];
  let flat = "";
  let prevSpace = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) {
      if (prevSpace || !flat) continue;
      flat += " ";
      map.push(i);
      prevSpace = true;
    } else {
      flat += c.toLowerCase();
      map.push(i);
      prevSpace = false;
    }
  }
  const q = norm(quote);
  let at = flat.indexOf(q);
  let len = q.length;
  if (at < 0) {
    // khop mot phan: 60 ky tu dau cua doan trich
    const head = q.slice(0, 60);
    at = head.length >= 20 ? flat.indexOf(head) : -1;
    len = head.length;
  }
  if (at < 0) return null;
  return [map[at], map[Math.min(at + len - 1, map.length - 1)] + 1];
}

function SourcePanel({ draft, focus }: { draft: LessonDraft; focus: Focus }) {
  const sources = useDraftSources(draft.id);
  const [active, setActive] = React.useState(1);
  const [mode, setMode] = React.useState<"text" | "file">("text");
  const [lastFocus, setLastFocus] = React.useState<Focus>(null);
  if (focus !== lastFocus) {
    setLastFocus(focus);
    if (focus) {
      setActive(focus.doc);
      setMode("text");
    }
  }
  const list = sources.data ?? [];
  const src = list.find((s) => s.position === active) ?? list[0];

  return (
    <aside
      className="sticky top-4 flex h-[calc(100dvh-140px)] min-h-[480px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white"
      aria-label="Tài liệu nguồn"
    >
      <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        {list.map((s) => (
          <button
            key={s.position}
            type="button"
            onClick={() => setActive(s.position)}
            aria-pressed={src?.position === s.position}
            className={cn(
              "max-w-[46%] truncate rounded-md px-2.5 py-1.5 text-[12.5px] font-medium",
              src?.position === s.position
                ? "bg-white shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:bg-white",
            )}
            title={s.title}
          >
            {s.position}. {s.kind === "LESSON" ? "Bài cũ" : s.title}
          </button>
        ))}
        <span className="flex-1" />
        {src?.kind === "DOCUMENT" && (
          <div
            className="flex rounded-md bg-white p-0.5 ring-1 ring-slate-200"
            role="group"
            aria-label="Kiểu xem"
          >
            {(["text", "file"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded px-2 py-1 text-[12px]",
                  mode === m ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                {m === "text" ? "Chữ" : "Bản gốc"}
              </button>
            ))}
          </div>
        )}
      </div>
      {sources.isPending ? (
        <div className="space-y-3 p-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : !src ? (
        <p className="p-6 text-center text-sm text-slate-500">Không có tài liệu nguồn.</p>
      ) : mode === "file" && src.documentId ? (
        <OriginalFile source={src} page={focus?.doc === src.position ? focus.page : null} />
      ) : (
        <SourceText source={src} focus={focus?.doc === src.position ? focus : null} />
      )}
    </aside>
  );
}

function SourceText({ source, focus }: { source: DraftSource; focus: Focus }) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!focus) return;
    const el = containerRef.current?.querySelector<HTMLElement>(`[data-page="${focus.page}"]`);
    const mark = el?.querySelector<HTMLElement>("mark");
    (mark ?? el)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focus]);
  const label = source.kind === "LESSON" ? "Học liệu" : "Trang";
  return (
    <div ref={containerRef} className="min-h-0 flex-1 overflow-y-auto p-4">
      {!source.hasTextLayer && (
        <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
          Tài liệu là ảnh / bản scan: không có chữ để đối chiếu tự động — chuyển sang “Bản gốc” để so bằng
          mắt.
        </p>
      )}
      {focus && (
        <div className="mb-3 rounded-md border border-violet-200 bg-[#F5F3FF] px-3 py-2 text-[12.5px] text-slate-700">
          <span className={cn("font-semibold", AI_PURPLE)}>Đoạn trích AI ghi (trang {focus.page}): </span>“
          {focus.quote}”
        </div>
      )}
      <div className="space-y-4">
        {source.pages.map((p) => {
          const hit = focus && focus.page === p.pageNo ? locateQuote(p.text, focus.quote) : null;
          return (
            <section
              key={p.pageNo}
              data-page={p.pageNo}
              className={cn(
                "rounded-lg border p-3",
                focus?.page === p.pageNo ? "border-violet-300 ring-2 ring-violet-100" : "border-slate-200",
              )}
            >
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-slate-500 uppercase">
                <FileText className="size-3.5" aria-hidden /> {label} {p.pageNo}
                {p.title && <span className="normal-case">· {p.title}</span>}
              </h3>
              <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-slate-800">
                {hit ? (
                  <>
                    {p.text.slice(0, hit[0])}
                    <mark className="rounded bg-yellow-200 px-0.5">{p.text.slice(hit[0], hit[1])}</mark>
                    {p.text.slice(hit[1])}
                  </>
                ) : (
                  p.text || <span className="text-slate-400 italic">(trang không có chữ)</span>
                )}
              </p>
              {focus?.page === p.pageNo && !hit && (
                <p className="mt-2 text-[12px] text-red-600">
                  Không tìm thấy nguyên văn đoạn trích trên trang này.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function OriginalFile({ source, page }: { source: DraftSource; page: number | null }) {
  const file = useDocumentFileUrl(source.documentId, true);
  if (file.isPending) return <Skeleton className="m-4 flex-1" />;
  if (file.isError || !file.data) return <p className="p-6 text-sm text-red-600">Không tải được tệp gốc.</p>;
  if (source.mimeType.startsWith("image/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={file.data} alt={source.title} className="min-h-0 flex-1 object-contain p-2" />;
  }
  return (
    <iframe
      key={page ?? 0}
      title={`Bản gốc: ${source.title}`}
      src={`${file.data}#page=${page ?? source.pageFrom ?? 1}`}
      className="min-h-0 w-full flex-1"
    />
  );
}

// ---------------- cot phai: khoi ----------------

const toView = (i: DraftItem) => ({
  heading: i.heading,
  content: i.content,
  level: i.level || undefined,
  solution: i.solution || undefined,
  answer: i.answer || undefined,
});

function SectionCard({
  draft,
  section,
  open,
  onFocus,
}: {
  draft: LessonDraft;
  section: DraftSection;
  open: boolean;
  onFocus: (f: Focus) => void;
}) {
  const review = useReviewSection(draft.id);
  const update = useUpdateSection(draft.id);
  const regenerate = useRegenerateSection(draft.id);
  const upload = useUploadImage();
  const [editing, setEditing] = React.useState(false);
  const [askAck, setAskAck] = React.useState(false);
  const [regenOpen, setRegenOpen] = React.useState(false);
  const state = draft.review[section.key];
  const job = draft.sectionJobs.find((j) => j.sectionKey === section.key);
  const regenerating = !!job && isActive(job.status);
  const red = hasRed(section);
  const optionalEmpty = !section.required && !section.items.length;
  const fileInput = React.useRef<HTMLInputElement>(null);
  const pendingSlot = React.useRef<{ item: number; slot: number } | null>(null);
  const [uploadingSlot, setUploadingSlot] = React.useState<string | null>(null);

  const keep = (ack: boolean) =>
    review.mutate(
      { key: section.key, state: "KEPT", acknowledgeWarnings: ack },
      { onSuccess: () => setAskAck(false), onError: (e) => toast.error(errorMessage(e)) },
    );

  /** Thay o "[Can hinh]" thu `slot` cua y bang anh vua tai roi luu khoi. */
  const onImage = async (file: File) => {
    const target = pendingSlot.current;
    if (!target) return;
    try {
      const res = await upload.mutateAsync(file);
      const items = section.items.map(toInput);
      const it = items[target.item];
      let n = -1;
      const replace = (text: string) =>
        text.replace(/\[Cần hình:([^\]]*)\]/g, (m, label: string) => {
          n++;
          return n === target.slot ? `![${label.replace(/\(trang \d+\)/, "").trim()}](${res.secureUrl})` : m;
        });
      it.content = replace(it.content);
      if (n < target.slot) it.solution = replace(it.solution);
      await update.mutateAsync({ key: section.key, items });
      toast.success("Đã chèn ảnh vào bài");
    } catch (e) {
      toast.error(errorMessage(e, "Không tải được ảnh"));
    }
  };

  const sectionTitle = (
    <SectionHeading
      blockKey={section.key as SectionBlockKey}
      title={section.title}
      id={`khoi-${section.key}`}
    >
      <Chip className={section.required ? "bg-slate-100 text-slate-600" : "bg-slate-50 text-slate-400"}>
        {section.required ? "Bắt buộc" : "Tùy chọn"}
      </Chip>
      {state && (
        <Chip className="bg-emerald-50 text-emerald-700">
          <Check className="size-3" aria-hidden /> {state === "EDITED" ? "Đã sửa" : "Đã giữ"}
        </Chip>
      )}
    </SectionHeading>
  );

  return (
    <section
      aria-labelledby={`khoi-${section.key}`}
      className={cn(
        "relative rounded-xl border bg-white p-5",
        state
          ? "border-emerald-200"
          : needsReview(section)
            ? "border-slate-200"
            : "border-dashed border-slate-200",
      )}
    >
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">{sectionTitle}</div>
        {open && !editing && (
          <div className="flex items-center gap-1.5">
            {state ? (
              <Button
                size="sm"
                variant="ghost"
                className="h-8"
                onClick={() => review.mutate({ key: section.key, state: "PENDING" })}
                disabled={review.isPending}
              >
                <RotateCcw /> Bỏ giữ
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 bg-emerald-600 hover:bg-emerald-700"
                disabled={
                  regenerating || review.isPending || (optionalEmpty && section.key !== "QUICK_CHECK")
                }
                onClick={() => (red ? setAskAck(true) : keep(false))}
              >
                <Check /> Giữ
              </Button>
            )}
            {section.key !== "QUICK_CHECK" && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8"
                  disabled={regenerating}
                  onClick={() => setEditing(true)}
                >
                  <Pencil /> Sửa
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8 border-violet-200 text-[#7C3AED] hover:bg-violet-50"
                  disabled={regenerating}
                  onClick={() => setRegenOpen(true)}
                >
                  <Sparkles /> Soạn lại
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      <WarningList warnings={section.warnings} className="mb-3" />
      {job?.status === "FAILED" && (
        <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
          Lần soạn lại gần nhất bị lỗi: {job.error}
        </p>
      )}

      {section.key === "QUICK_CHECK" ? (
        <QuickCheckEditor draft={draft} open={open} />
      ) : editing ? (
        <SectionEditor
          section={section}
          pending={update.isPending}
          onCancel={() => setEditing(false)}
          onSave={(items) =>
            update.mutate(
              { key: section.key, items },
              {
                onSuccess: () => (
                  setEditing(false),
                  toast.success("Đã lưu khối — khối được tính là đã duyệt")
                ),
                onError: (e) => toast.error(errorMessage(e)),
              },
            )
          }
        />
      ) : optionalEmpty ? (
        <p className="rounded-lg border border-dashed p-4 text-[13px] text-slate-500">
          Tài liệu không có nội dung cho khối tùy chọn này — bỏ trống cũng xuất bản được, hoặc bấm “Sửa” /
          “Soạn lại” để thêm.
        </p>
      ) : (
        <SectionBlock
          blockKey={section.key as SectionBlockKey}
          items={section.items.map(toView)}
          solutionsOpen
          renderPlaceholder={(label, item, slot) => (
            <div className="my-3 flex items-center gap-3 rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/60 p-3">
              <ImagePlus className="size-5 shrink-0 text-amber-600" aria-hidden />
              <span className="min-w-0 flex-1 text-[13px] text-amber-900">
                <span className="font-semibold">Cần hình:</span> {label}
              </span>
              {open && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8"
                  disabled={upload.isPending || update.isPending}
                  onClick={() => {
                    pendingSlot.current = { item, slot };
                    setUploadingSlot(`${item}:${slot}`);
                    fileInput.current?.click();
                  }}
                >
                  {upload.isPending && uploadingSlot === `${item}:${slot}` ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <ImagePlus />
                  )}{" "}
                  Tải ảnh
                </Button>
              )}
            </div>
          )}
          itemExtra={(i) => <ItemMeta item={section.items[i]} onFocus={onFocus} />}
        />
      )}
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onImage(f);
        }}
      />

      {regenerating && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-white/80 backdrop-blur-[1px]"
          aria-live="polite"
        >
          <LoaderCircle className={cn("size-6 animate-spin", AI_PURPLE)} aria-hidden />
          <p className={cn("text-sm font-semibold", AI_PURPLE)}>AI đang soạn lại khối này…</p>
        </div>
      )}

      <Dialog open={askAck} onOpenChange={setAskAck}>
        <DialogContent className="max-w-[480px] rounded-xl p-5">
          <DialogTitle className="text-lg">Khối còn cảnh báo đỏ</DialogTitle>
          <DialogDescription className="mt-1 text-[13.5px]">
            Hãy kiểm tra các cảnh báo dưới đây. Nếu nội dung vẫn đúng, xác nhận đã xem để giữ khối; nếu sai,
            bấm “Sửa” hoặc “Soạn lại”.
          </DialogDescription>
          <WarningList warnings={allWarnings(section).filter((w) => w.severity === "RED")} className="mt-3" />
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAskAck(false)}>
              Xem lại
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={review.isPending}
              onClick={() => keep(true)}
            >
              <Check /> Đã xem, vẫn giữ
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <RegenerateDialog
        open={regenOpen}
        onOpenChange={setRegenOpen}
        title={section.title}
        pending={regenerate.isPending}
        onConfirm={(note) =>
          regenerate.mutate(
            { key: section.key, note },
            {
              onSuccess: () => (setRegenOpen(false), toast.success("Đã xếp hàng soạn lại khối")),
              onError: (e) => toast.error(errorMessage(e)),
            },
          )
        }
      />
    </section>
  );
}

function ItemMeta({ item, onFocus }: { item: DraftItem; onFocus: (f: Focus) => void }) {
  if (!item.sourceDoc && !item.warnings.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {item.sourceDoc > 0 && (
        <button
          type="button"
          onClick={() => onFocus({ doc: item.sourceDoc, page: item.sourcePage, quote: item.sourceQuote })}
          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[12px] text-slate-600 hover:bg-violet-100 hover:text-[#6D28D9]"
          title={item.sourceQuote ? `“${item.sourceQuote}”` : undefined}
        >
          <FileText className="size-3.5" aria-hidden /> Nguồn {item.sourceDoc} · tr. {item.sourcePage}
        </button>
      )}
      {item.warnings.length > 0 && <WarningList warnings={item.warnings} />}
    </div>
  );
}

function RegenerateDialog({
  open,
  onOpenChange,
  title,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  pending: boolean;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = React.useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => (!v && setNote(""), onOpenChange(v))}>
      <DialogContent className="max-w-[480px] rounded-xl p-5">
        <DialogTitle className={cn("flex items-center gap-2 text-lg", AI_PURPLE)}>
          <Sparkles className="size-5" aria-hidden /> Soạn lại “{title}”
        </DialogTitle>
        <DialogDescription className="mt-1 text-[13.5px]">
          AI viết lại riêng khối này từ tài liệu nguồn, các khối khác giữ nguyên. Khối mới cần được duyệt lại.
        </DialogDescription>
        <FormRow id="regen-note" label="Yêu cầu thêm (không bắt buộc)" className="mt-4">
          <TextArea
            id="regen-note"
            rows={3}
            maxLength={500}
            placeholder="Ví dụ: thêm một ví dụ vận dụng cao; viết ngắn gọn hơn"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </FormRow>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            className="bg-[#7C3AED] hover:bg-[#6D28D9]"
            disabled={pending}
            onClick={() => onConfirm(note)}
          >
            <Sparkles /> {pending ? "Đang xếp hàng…" : "Soạn lại"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Sua cac y cua khoi (Markdown + LaTeX, xem truoc ben duoi). */
function SectionEditor({
  section,
  pending,
  onCancel,
  onSave,
}: {
  section: DraftSection;
  pending: boolean;
  onCancel: () => void;
  onSave: (items: SectionItemInput[]) => void;
}) {
  const [items, setItems] = React.useState<SectionItemInput[]>(() =>
    section.items.length ? section.items.map(toInput) : [emptyItem()],
  );
  const single = section.key === "SUMMARY";
  const example = section.key === "EXAMPLES";
  const headingLabel: Record<string, string> = {
    KNOWLEDGE: "Tên kiến thức (tiêu đề hộp Ghi nhớ)",
    METHODS: "Tên dạng bài",
    EXAMPLES: "Tên ví dụ",
    MISTAKES: "Cách làm SAI",
  };
  const contentLabel: Record<string, string> = {
    SUMMARY: "Tóm tắt (tối đa 300 ký tự)",
    EXAMPLES: "Đề bài",
    MISTAKES: "Cách làm ĐÚNG và vì sao",
  };
  const set = (i: number, patch: Partial<SectionItemInput>) =>
    setItems((xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setItems((xs) => {
      const next = [...xs];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });
  const summaryLen = single ? (items[0]?.content.trim().length ?? 0) : 0;

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-lg border border-slate-200 p-3">
          {!single && (
            <div className="mb-2 flex items-center gap-1">
              <span className="text-[12px] font-semibold text-slate-500">Ý {i + 1}</span>
              <span className="flex-1" />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-1.5"
                aria-label={`Đưa ý ${i + 1} lên`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-1.5"
                aria-label={`Đưa ý ${i + 1} xuống`}
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-1.5 text-red-600"
                aria-label={`Xóa ý ${i + 1}`}
                onClick={() => setItems((xs) => xs.filter((_, k) => k !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          )}
          {headingLabel[section.key] && (
            <FormRow id={`h-${section.key}-${i}`} label={headingLabel[section.key]} className="mb-2">
              <TextInput
                id={`h-${section.key}-${i}`}
                value={it.heading}
                maxLength={300}
                onChange={(e) => set(i, { heading: e.target.value })}
              />
            </FormRow>
          )}
          <FormRow
            id={`c-${section.key}-${i}`}
            label={contentLabel[section.key] ?? "Nội dung"}
            hint={
              single
                ? `${summaryLen}/300 ký tự`
                : "Markdown + LaTeX ($...$). Ô hình: [Cần hình: mô tả (trang N)]"
            }
            error={single && summaryLen > 300 ? "Tóm tắt quá 300 ký tự" : null}
          >
            <MarkdownEditor
              id={`c-${section.key}-${i}`}
              value={it.content}
              onChange={(v) => set(i, { content: v })}
              preview="below"
              minRows={single ? 2 : 3}
            />
          </FormRow>
          {example && (
            <div className="mt-2 grid grid-cols-[180px_minmax(0,1fr)] gap-3">
              <FormRow id={`l-${i}`} label="Mức độ">
                <SmallSelect
                  id={`l-${i}`}
                  value={it.level}
                  onChange={(e) => set(i, { level: e.target.value })}
                >
                  <option value="">—</option>
                  {Object.entries(LEVEL_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </SmallSelect>
              </FormRow>
              <FormRow id={`a-${i}`} label="Đáp số">
                <TextInput
                  id={`a-${i}`}
                  value={it.answer}
                  maxLength={300}
                  onChange={(e) => set(i, { answer: e.target.value })}
                />
              </FormRow>
              <FormRow id={`s-${i}`} label="Lời giải" className="col-span-2">
                <MarkdownEditor
                  id={`s-${i}`}
                  value={it.solution}
                  onChange={(v) => set(i, { solution: v })}
                  preview="below"
                  minRows={3}
                />
              </FormRow>
            </div>
          )}
        </div>
      ))}
      <div className="flex items-center gap-2">
        {!single && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setItems((xs) => [...xs, emptyItem()])}
          >
            <Plus /> Thêm ý
          </Button>
        )}
        <span className="flex-1" />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-9"
          onClick={onCancel}
          disabled={pending}
        >
          Hủy
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-9"
          disabled={pending || items.some((x) => !x.content.trim()) || (single && summaryLen > 300)}
          onClick={() =>
            onSave(items.map((x) => ({ ...x, heading: x.heading.trim(), content: x.content.trim() })))
          }
        >
          {pending ? "Đang lưu…" : "Lưu khối"}
        </Button>
      </div>
    </div>
  );
}

/** Khoi 7: cau tu kiem tra da chon + doi cau tu ngan hang. */
function QuickCheckEditor({ draft, open }: { draft: LessonDraft; open: boolean }) {
  const [picking, setPicking] = React.useState(false);
  return (
    <div className="space-y-2.5">
      {draft.quickCheck.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-[13px] text-slate-500">
          Chưa có câu tự kiểm tra. Chuyên đề cần có câu đã duyệt trong ngân hàng (có thể dùng “AI sinh đề”).
        </p>
      ) : (
        <ol className="space-y-2">
          {draft.quickCheck.map((q, i) => (
            <li key={q.questionId} className="flex gap-3 rounded-lg border border-slate-200 p-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded bg-emerald-100 text-xs font-bold text-emerald-700">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1 text-[13.5px]">
                <Markdown>{q.stem}</Markdown>
                {q.options.length > 0 && (
                  <ul className="mt-1 grid grid-cols-2 gap-x-4 text-[13px] text-slate-600">
                    {q.options.map((o, k) => (
                      <li
                        key={k}
                        className={cn(
                          "flex gap-1",
                          String.fromCharCode(65 + k) === q.correctOption && "font-semibold text-emerald-700",
                        )}
                      >
                        {String.fromCharCode(65 + k)}. <Markdown inline>{o}</Markdown>
                      </li>
                    ))}
                  </ul>
                )}
                {q.answerValue && (
                  <p className="mt-1 text-[13px] text-emerald-700">Đáp án: {q.answerValue}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-slate-400">#{q.questionId}</span>
            </li>
          ))}
        </ol>
      )}
      {open && (
        <Button variant="secondary" size="sm" onClick={() => setPicking(true)}>
          <RefreshCw /> Đổi câu
        </Button>
      )}
      {picking && <QuickCheckPicker draft={draft} onClose={() => setPicking(false)} />}
    </div>
  );
}

function QuickCheckPicker({ draft, onClose }: { draft: LessonDraft; onClose: () => void }) {
  const candidates = useQuickCheckCandidates(draft.id, true);
  const save = useUpdateQuickCheck(draft.id);
  const [chosen, setChosen] = React.useState<number[]>(() => draft.quickCheck.map((q) => q.questionId));
  const toggle = (id: number) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 5 ? c : [...c, id]));
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[88dvh] max-w-[680px] overflow-y-auto rounded-xl p-5">
        <DialogTitle className="text-lg">Chọn câu tự kiểm tra</DialogTitle>
        <DialogDescription className="mt-1 text-[13.5px]">
          Câu đơn đã duyệt thuộc chuyên đề này. Chọn 3–5 câu, trải đều mức độ. Đã chọn {chosen.length}/5.
        </DialogDescription>
        <div className="mt-4 space-y-2">
          {candidates.isPending ? (
            <Skeleton className="h-40" />
          ) : !candidates.data?.length ? (
            <p className="text-sm text-slate-500">Chưa có câu đã duyệt nào trong chuyên đề.</p>
          ) : (
            candidates.data.map((q) => (
              <label
                key={q.questionId}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 text-[13.5px]",
                  chosen.includes(q.questionId)
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-slate-200 hover:bg-slate-50",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={chosen.includes(q.questionId)}
                  onChange={() => toggle(q.questionId)}
                />
                <div className="min-w-0 flex-1">
                  <Markdown>{q.stem}</Markdown>
                  <p className="mt-0.5 text-xs text-slate-500">
                    #{q.questionId} · {q.type === "FILL_IN" ? "Điền đáp án" : "Trắc nghiệm"}
                  </p>
                </div>
              </label>
            ))
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button
            disabled={!chosen.length || save.isPending}
            onClick={() =>
              save.mutate(chosen, {
                onSuccess: () => (toast.success("Đã cập nhật câu tự kiểm tra"), onClose()),
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          >
            Lưu {chosen.length} câu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** So sanh bai cu (truoc chuan hoa) voi ban nhap. */
function CompareDialog({
  open,
  onOpenChange,
  draft,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  draft: LessonDraft;
}) {
  const prev = draft.previous!;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* chieu cao co dinh + flex: moi cot tu cuon rieng (truoc day cot cao bang noi dung nen bi cat) */}
      <DialogContent className="flex h-[90dvh] max-w-[1100px] flex-col overflow-hidden rounded-xl p-0">
        <DialogTitle className="shrink-0 border-b px-5 py-3 pr-14 text-lg">So sánh với bài cũ</DialogTitle>
        <DialogDescription className="sr-only">Bài cũ bên trái, bản chuẩn hóa bên phải</DialogDescription>
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)] divide-x">
          <div className="min-h-0 overflow-y-auto overscroll-contain p-5" tabIndex={0} aria-label="Bài cũ">
            <p className="mb-2 text-[12px] font-semibold tracking-wide text-slate-500 uppercase">Bài cũ</p>
            <h3 className="text-lg font-semibold">{prev.title}</h3>
            {prev.summary && <p className="mt-1 text-[13.5px] text-slate-600">{prev.summary}</p>}
            <div className="mt-4 space-y-4">
              {prev.materials.map((m, i) => (
                <div key={i} className="rounded-lg border border-slate-200 p-3">
                  <p className="mb-1 text-[13px] font-semibold">
                    {m.title} <span className="text-xs font-normal text-slate-400">{m.type}</span>
                  </p>
                  {m.body ? (
                    <Markdown className="text-[13.5px]">{m.body}</Markdown>
                  ) : (
                    m.url && <p className="text-xs text-slate-500">{m.url}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div
            className="min-h-0 overflow-y-auto overscroll-contain p-5"
            tabIndex={0}
            aria-label="Bản chuẩn hóa"
          >
            <p className={cn("mb-2 text-[12px] font-semibold tracking-wide uppercase", AI_PURPLE)}>
              Bản chuẩn hóa
            </p>
            <h3 className="text-lg font-semibold">{draft.title}</h3>
            <div className="mt-4 space-y-6">
              {draft.sections
                .filter((s) => s.items.length && s.key !== "QUICK_CHECK")
                .map((s) => (
                  <div key={s.key}>
                    <SectionHeading blockKey={s.key as SectionBlockKey} title={s.title} />
                    <SectionBlock blockKey={s.key as SectionBlockKey} items={s.items.map(toView)} />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
