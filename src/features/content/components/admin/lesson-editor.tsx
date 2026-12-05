"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ComingSoon,
  ConfirmDialog,
  FormRow,
  Panel,
  Switch,
  TextArea,
  TextInput,
} from "@/components/admin/admin-ui";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import {
  useAdminLesson,
  useDeleteLesson,
  useDeleteMaterial,
  useSaveMaterial,
  useUpdateLesson,
  type MaterialRequest,
} from "../../api/admin";
import type { LessonDetail, Material, MaterialType } from "../../types";
import { embedUrl, MATERIAL_META, MaterialBody, materialTitle } from "../material-block";
import { LessonAiActions } from "@/features/lesson-ai/components/lesson-ai-actions";

const URL_RE = /^https?:\/\/\S+$/;

export function LessonEditorScreen() {
  const id = Number(useParams<{ lessonId: string }>().lessonId) || null;
  const lesson = useAdminLesson(id);
  if (lesson.isPending)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-96" />
      </div>
    );
  if (lesson.isError || !lesson.data)
    return (
      <div
        role="alert"
        className="mx-auto mt-10 max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center text-sm"
      >
        {isApiError(lesson.error) ? lesson.error.message : "Không tải được bài học."}
        <Link href="/admin/kien-thuc" className="text-primary mt-3 block hover:underline">
          Về Kiến thức
        </Link>
      </div>
    );
  return <LessonEditor key={lesson.data.id} lesson={lesson.data} />;
}

/** C2: form bai hoc + danh sach hoc lieu keo tha + xem truoc nhu hoc sinh thay. */
function LessonEditor({ lesson }: { lesson: LessonDetail }) {
  const router = useRouter();
  const index = useTopicIndex();
  const update = useUpdateLesson(lesson.id);
  const del = useDeleteLesson();
  const saveMaterial = useSaveMaterial(lesson.id);

  const initial = React.useMemo(
    () => ({
      title: lesson.title,
      summary: lesson.summary ?? "",
      displayOrder: String(lesson.displayOrder),
      isActive: lesson.isActive,
    }),
    [lesson],
  );
  const [form, setForm] = React.useState(initial);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [editing, setEditing] = React.useState<{ id?: number; type: MaterialType } | null>(null);
  const [order, setOrder] = React.useState<Material[]>(() =>
    [...lesson.materials].sort((a, b) => a.displayOrder - b.displayOrder),
  );
  const [prevMaterials, setPrevMaterials] = React.useState(lesson.materials);
  if (prevMaterials !== lesson.materials) {
    setPrevMaterials(lesson.materials);
    setOrder([...lesson.materials].sort((a, b) => a.displayOrder - b.displayOrder));
  }
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || !!editing;
  useUnsavedGuard(dirty);

  const topic = index.byId.get(lesson.topicId);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const save = () => {
    setError(null);
    if (!form.title.trim()) return setError("Tiêu đề bài học không được để trống");
    if (!/^\d+$/.test(form.displayOrder)) return setError("Thứ tự hiển thị không được âm");
    update.mutate(
      {
        title: form.title.trim(),
        summary: form.summary.trim() || null,
        displayOrder: Number(form.displayOrder),
        isActive: form.isActive,
      },
      {
        onSuccess: () => toast.success("Đã lưu bài học"),
        onError: (e) => setError(isApiError(e) ? e.message : "Không lưu được"),
      },
    );
  };

  /** Keo tha: cap nhat displayOrder cua cac hoc lieu doi vi tri (PUT tung hoc lieu). */
  const onDragEnd = async (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = order.findIndex((m) => m.id === e.active.id);
    const to = order.findIndex((m) => m.id === e.over!.id);
    const next = arrayMove(order, from, to);
    setOrder(next);
    const changed = next
      .map((m, i) => ({ m, displayOrder: i + 1 }))
      .filter(({ m, displayOrder }) => m.displayOrder !== displayOrder);
    try {
      await Promise.all(
        changed.map(({ m, displayOrder }) =>
          saveMaterial.mutateAsync({
            id: m.id,
            body: { type: m.type, title: materialTitle(m), url: m.url, body: m.body, displayOrder },
          }),
        ),
      );
      toast.success("Đã đổi thứ tự học liệu");
    } catch (err) {
      toast.error(isApiError(err) ? err.message : "Không lưu được thứ tự mới");
      setOrder([...lesson.materials].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  };

  const previewLesson = { ...lesson, title: form.title, summary: form.summary };

  return (
    <div className="pb-6">
      <AdminPageHeader
        crumbs={[
          { label: "Kiến thức", href: "/admin/kien-thuc" },
          ...(topic
            ? [{ label: topic.subject.name, href: `/admin/kien-thuc?mon=${topic.subject.code}` }]
            : []),
          ...(topic
            ? topic.path.map((name, i) => ({
                label: name,
                href:
                  i === topic.path.length - 1
                    ? `/admin/kien-thuc?mon=${topic.subject.code}&cd=${lesson.topicId}`
                    : undefined,
              }))
            : [{ label: lesson.topicName }]),
          { label: lesson.title },
        ]}
        title={<span className="line-clamp-1">{lesson.title}</span>}
        actions={
          <>
            <LessonAiActions lesson={lesson} />
            <label className="flex items-center gap-2 text-[13px] text-slate-700">
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                label="Hiển thị với học sinh"
              />
              Hiển thị với học sinh
            </label>
            <Button
              variant="secondary"
              size="sm"
              className="h-9 border-red-300 text-red-700 hover:bg-red-50"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 /> Xóa bài học
            </Button>
            <Button size="sm" className="h-9" onClick={save} disabled={update.isPending}>
              {update.isPending ? "Đang lưu…" : "Lưu"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-5">
        <div className="space-y-4">
          <Panel title="Thông tin bài học">
            {error && (
              <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {error}
              </p>
            )}
            <div className="grid grid-cols-[minmax(0,1fr)_140px] gap-4">
              <FormRow id="lesson-title" label="Tiêu đề" required>
                <TextInput
                  id="lesson-title"
                  maxLength={255}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </FormRow>
              <FormRow id="lesson-order" label="Thứ tự hiển thị">
                <TextInput
                  id="lesson-order"
                  inputMode="numeric"
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, displayOrder: e.target.value.replace(/\D/g, "") }))
                  }
                />
              </FormRow>
            </div>
            <FormRow id="lesson-summary" label="Tóm tắt" className="mt-3">
              <TextArea
                id="lesson-summary"
                rows={3}
                value={form.summary}
                onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              />
            </FormRow>
          </Panel>

          <Panel
            title={`Học liệu (${order.length})`}
            actions={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" className="h-8" disabled={!!editing}>
                    <Plus /> Thêm học liệu
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 text-[13px]">
                  {(Object.keys(MATERIAL_META) as MaterialType[]).map((t) => {
                    const Icon = MATERIAL_META[t].icon;
                    return (
                      <DropdownMenuItem key={t} onSelect={() => setEditing({ type: t })}>
                        <Icon className="size-4" aria-hidden /> {TYPE_LABEL[t]}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            }
          >
            {order.length === 0 && !editing && (
              <p className="py-6 text-center text-[13px] text-slate-500">Bài học chưa có học liệu.</p>
            )}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={order.map((m) => m.id)} strategy={verticalListSortingStrategy}>
                <ul className="space-y-2" aria-label="Học liệu (kéo thả để đổi thứ tự)">
                  {order.map((m) =>
                    editing?.id === m.id ? (
                      <li key={m.id}>
                        <MaterialForm
                          lessonId={lesson.id}
                          material={m}
                          type={m.type}
                          onDone={() => setEditing(null)}
                        />
                      </li>
                    ) : (
                      <SortableMaterial
                        key={m.id}
                        m={m}
                        lessonId={lesson.id}
                        disabled={!!editing}
                        onEdit={() => setEditing({ id: m.id, type: m.type })}
                      />
                    ),
                  )}
                </ul>
              </SortableContext>
            </DndContext>
            {editing && !editing.id && (
              <div className="mt-2">
                <MaterialForm lessonId={lesson.id} type={editing.type} onDone={() => setEditing(null)} />
              </div>
            )}
            {order.length > 1 && (
              <p className="mt-3 text-xs text-slate-500">
                Kéo biểu tượng ⋮⋮ (hoặc dùng phím cách + mũi tên) để đổi thứ tự.
              </p>
            )}
          </Panel>
        </div>

        <aside className="sticky top-[72px] self-start">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
              <h2 className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">Xem trước</h2>
              <span className="text-xs text-slate-400">như học sinh thấy (học liệu đã lưu)</span>
            </div>
            <div className="max-h-[calc(100dvh-170px)] origin-top overflow-y-auto p-4 text-[13px]">
              <h3 className="text-lg font-bold text-slate-900">
                {previewLesson.title || "(chưa có tiêu đề)"}
              </h3>
              {previewLesson.summary && <p className="mt-1 text-slate-600">{previewLesson.summary}</p>}
              <div className="mt-4 space-y-5">
                {order.map((m) => (
                  <section key={m.id}>
                    <p className="mb-1.5 text-sm font-semibold text-slate-800">{materialTitle(m)}</p>
                    <MaterialBody m={m} />
                  </section>
                ))}
              </div>
              <p className="mt-6 flex items-center gap-2 text-xs text-slate-400">
                Xem song song trên thiết bị học sinh (Live Mirror) <ComingSoon />
              </p>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Xóa bài học “${lesson.title}”?`}
        description="Bài học và toàn bộ học liệu bên trong sẽ bị xóa. Thao tác này không hoàn tác được."
        confirmLabel="Xóa bài học"
        destructive
        pending={del.isPending}
        onConfirm={() =>
          del.mutate(
            { id: lesson.id, topicId: lesson.topicId },
            {
              onSuccess: () => {
                toast.success("Đã xóa bài học");
                setForm(initial);
                router.push(
                  topic
                    ? `/admin/kien-thuc?mon=${topic.subject.code}&cd=${lesson.topicId}`
                    : "/admin/kien-thuc",
                );
              },
              onError: (e) => toast.error(isApiError(e) ? e.message : "Không xóa được bài học"),
            },
          )
        }
      />
    </div>
  );
}

const TYPE_LABEL: Record<MaterialType, string> = {
  TEXT: "Văn bản (Markdown + LaTeX)",
  VIDEO: "Video",
  PDF: "PDF",
  LINK: "Liên kết",
};

function SortableMaterial({
  m,
  lessonId,
  disabled,
  onEdit,
}: {
  m: Material;
  lessonId: number;
  disabled: boolean;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: m.id,
    disabled,
  });
  const remove = useDeleteMaterial(lessonId);
  const [confirm, setConfirm] = React.useState(false);
  const Icon = MATERIAL_META[m.type].icon;
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      className={cn(
        "flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-2",
        isDragging && "relative z-10 shadow-lg ring-2 ring-blue-300",
      )}
    >
      <button
        type="button"
        aria-label={`Kéo để đổi thứ tự: ${materialTitle(m)}`}
        className="cursor-grab touch-none rounded p-1 text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="flex size-7 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-600">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium">{materialTitle(m)}</span>
        <span className="block truncate text-xs text-slate-500">
          {TYPE_LABEL[m.type]}
          {m.url ? ` · ${m.url}` : m.body ? ` · ${m.body.slice(0, 60)}…` : ""}
        </span>
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0"
        aria-label={`Sửa ${materialTitle(m)}`}
        onClick={onEdit}
        disabled={disabled}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0 text-red-600 hover:bg-red-50"
        aria-label={`Xóa ${materialTitle(m)}`}
        onClick={() => setConfirm(true)}
      >
        <Trash2 />
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Xóa học liệu “${materialTitle(m)}”?`}
        description="Thao tác này không hoàn tác được."
        confirmLabel="Xóa"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(m.id, {
            onSuccess: () => (toast.success("Đã xóa học liệu"), setConfirm(false)),
            onError: (e) => toast.error(isApiError(e) ? e.message : "Không xóa được"),
          })
        }
      />
    </li>
  );
}

/** Tao / sua mot hoc lieu theo loai: TEXT can noi dung, VIDEO/PDF/LINK can URL http(s). */
function MaterialForm({
  lessonId,
  material,
  type,
  onDone,
}: {
  lessonId: number;
  material?: Material;
  type: MaterialType;
  onDone: () => void;
}) {
  const save = useSaveMaterial(lessonId);
  const [title, setTitle] = React.useState(material?.title ?? "");
  const [url, setUrl] = React.useState(material?.url ?? "");
  const [body, setBody] = React.useState(material?.body ?? "");
  const [errors, setErrors] = React.useState<{ title?: string; url?: string; body?: string; form?: string }>(
    {},
  );
  const Icon = MATERIAL_META[type].icon;
  const embed = type === "VIDEO" && URL_RE.test(url) ? embedUrl(url) : null;

  const submit = () => {
    const errs: typeof errors = {};
    if (!title.trim()) errs.title = "Tiêu đề học liệu không được để trống";
    if (type === "TEXT") {
      if (!body.trim())
        errs.body = "Học liệu dạng TEXT cần có nội dung, dạng VIDEO/PDF/LINK cần có đường dẫn";
    } else if (!url.trim())
      errs.url = "Học liệu dạng TEXT cần có nội dung, dạng VIDEO/PDF/LINK cần có đường dẫn";
    else if (!URL_RE.test(url.trim())) errs.url = "Đường dẫn phải bắt đầu bằng http:// hoặc https://";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const req: MaterialRequest = {
      type,
      title: title.trim(),
      url: type === "TEXT" ? null : url.trim(),
      body: type === "TEXT" ? body : null,
      displayOrder: material?.displayOrder ?? null,
    };
    save.mutate(
      { id: material?.id, body: req },
      {
        onSuccess: () => (toast.success(material ? "Đã lưu học liệu" : "Đã thêm học liệu"), onDone()),
        onError: (e) => setErrors({ form: isApiError(e) ? e.message : "Không lưu được học liệu" }),
      },
    );
  };

  return (
    <div className="rounded-md border-2 border-blue-200 bg-blue-50/30 p-3">
      <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-slate-800">
        <Icon className="size-4" aria-hidden /> {material ? "Sửa" : "Thêm"} học liệu · {TYPE_LABEL[type]}
      </p>
      {errors.form && (
        <p role="alert" className="mb-2 rounded bg-red-50 px-2.5 py-1.5 text-[13px] text-red-700">
          {errors.form}
        </p>
      )}
      <div className="space-y-3">
        <FormRow
          id={`m-title-${material?.id ?? "new"}`}
          label={type === "LINK" ? "Tên hiển thị" : "Tiêu đề"}
          required
          error={errors.title}
        >
          <TextInput
            id={`m-title-${material?.id ?? "new"}`}
            autoFocus
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-white"
          />
        </FormRow>
        {type === "TEXT" ? (
          <FormRow id={`m-body-${material?.id ?? "new"}`} label="Nội dung" required error={errors.body}>
            <MarkdownEditor
              id={`m-body-${material?.id ?? "new"}`}
              value={body}
              onChange={setBody}
              invalid={!!errors.body}
              minRows={10}
            />
          </FormRow>
        ) : (
          <FormRow
            id={`m-url-${material?.id ?? "new"}`}
            label={type === "PDF" ? "URL file PDF" : "Đường dẫn (URL)"}
            required
            error={errors.url}
            hint={
              type === "PDF" ? (
                <span className="flex items-center gap-1.5">
                  Tải file lên để lấy URL <ComingSoon />
                </span>
              ) : type === "VIDEO" ? (
                "YouTube / Vimeo sẽ hiện khung nhúng."
              ) : undefined
            }
          >
            <TextInput
              id={`m-url-${material?.id ?? "new"}`}
              type="url"
              maxLength={500}
              value={url}
              placeholder="https://"
              aria-invalid={!!errors.url || undefined}
              onChange={(e) => setUrl(e.target.value)}
              className="bg-white"
            />
          </FormRow>
        )}
        {embed && (
          <div className="aspect-video overflow-hidden rounded-md border border-slate-200 bg-black">
            <iframe src={embed} title="Xem trước video" className="size-full" allowFullScreen />
          </div>
        )}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="secondary" size="sm" className="h-8" onClick={onDone}>
          Hủy
        </Button>
        <Button size="sm" className="h-8" onClick={submit} disabled={save.isPending}>
          {save.isPending ? "Đang lưu…" : "Lưu học liệu"}
        </Button>
      </div>
    </div>
  );
}
