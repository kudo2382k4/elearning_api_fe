"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ListOrdered, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ComingSoon,
  FormRow,
  Panel,
  SmallSelect,
  TextInput,
} from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSubjects } from "@/features/content/api/admin";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { apiGet, apiPut } from "@/lib/api/client";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { qbKeys, usePassage, useSavePassage } from "../../api";
import type { Passage, QuestionDetail, QuestionSummary, UpdateQuestionRequest } from "../../types";
import { StatusBadge } from "./badges";

export function PassageScreen() {
  const raw = useParams<{ passageId: string }>().passageId;
  const id = raw === "moi" ? null : Number(raw) || null;
  const passage = usePassage(id);
  if (id && passage.isPending)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-96" />
      </div>
    );
  if (id && (passage.isError || !passage.data))
    return (
      <div
        role="alert"
        className="mx-auto mt-10 max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center text-sm"
      >
        {isApiError(passage.error) ? passage.error.message : "Không tải được ngữ liệu."}
        <Link href="/admin/ngu-lieu" className="text-primary mt-3 block hover:underline">
          Về danh sách ngữ liệu
        </Link>
      </div>
    );
  return <PassageEditor key={id ?? "new"} passage={passage.data ?? null} />;
}

function PassageEditor({ passage }: { passage: Passage | null }) {
  const router = useRouter();
  const subjects = useAdminSubjects();
  const save = useSavePassage(passage?.id ?? null);
  const questions = passage?.questions ?? [];
  const initial = React.useMemo(
    () => ({
      subjectId: passage?.subjectId ?? 0,
      title: passage?.title ?? "",
      content: passage?.content ?? "",
    }),
    [passage],
  );
  const [form, setForm] = React.useState(initial);
  const [errors, setErrors] = React.useState<{ subjectId?: string; content?: string; form?: string }>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedGuard(dirty && !save.isPending);

  const submit = () => {
    const errs: typeof errors = {};
    if (!form.subjectId) errs.subjectId = "Môn học không được để trống";
    if (!form.content.trim()) errs.content = "Nội dung ngữ liệu không được để trống";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate(
      { subjectId: form.subjectId, title: form.title.trim() || null, content: form.content },
      {
        onSuccess: (p) => {
          toast.success(passage ? "Đã lưu ngữ liệu" : `Đã tạo ngữ liệu #${p.id}`);
          setForm({ subjectId: p.subjectId, title: p.title ?? "", content: p.content });
          if (!passage) router.replace(`/admin/ngu-lieu/${p.id}`);
        },
        onError: (e) => setErrors({ form: isApiError(e) ? e.message : "Không lưu được ngữ liệu" }),
      },
    );
  };

  const unapproved = questions.filter((q) => q.status !== "APPROVED").length;

  return (
    <>
      <AdminPageHeader
        crumbs={[
          { label: "Ngữ liệu chùm", href: "/admin/ngu-lieu" },
          { label: passage ? `#${passage.id}` : "Ngữ liệu mới" },
        ]}
        title={
          passage ? `Ngữ liệu #${passage.id}${passage.title ? ` · ${passage.title}` : ""}` : "Ngữ liệu mới"
        }
      />
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-5">
        <Panel
          title="Nội dung ngữ liệu"
          actions={
            <Button size="sm" className="h-8" onClick={submit} disabled={save.isPending}>
              {save.isPending ? "Đang lưu…" : "Lưu"}
            </Button>
          }
        >
          {errors.form && (
            <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {errors.form}
            </p>
          )}
          <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-4">
            <FormRow
              id="p-subject"
              label="Môn"
              required
              error={errors.subjectId}
              hint={
                questions.length
                  ? "Chùm đã có câu nên không đổi được môn (câu hỏi phải cùng môn với ngữ liệu)."
                  : undefined
              }
            >
              <SmallSelect
                id="p-subject"
                value={form.subjectId || ""}
                disabled={questions.length > 0}
                aria-invalid={!!errors.subjectId || undefined}
                onChange={(e) => setForm((f) => ({ ...f, subjectId: Number(e.target.value) }))}
              >
                <option value="">Chọn môn</option>
                {(subjects.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SmallSelect>
            </FormRow>
            <FormRow id="p-title" label="Tiêu đề">
              <TextInput
                id="p-title"
                maxLength={255}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </FormRow>
          </div>
          <FormRow
            id="p-content"
            label="Nội dung"
            required
            error={errors.content}
            className="mt-4"
            hint="Hỗ trợ Markdown, công thức LaTeX, bảng số liệu và ảnh (dán đường dẫn)."
          >
            <MarkdownEditor
              id="p-content"
              value={form.content}
              onChange={(v) => setForm((f) => ({ ...f, content: v }))}
              invalid={!!errors.content}
              minRows={14}
            />
          </FormRow>
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
            Biểu đồ phân bố năng lực của chùm <ComingSoon />
          </p>
        </Panel>

        <div className="space-y-4">
          {passage ? (
            <ClusterPanel passage={passage} />
          ) : (
            <Panel title="Các câu trong chùm">
              <p className="text-[13px] text-slate-500">Lưu ngữ liệu trước, sau đó thêm câu vào chùm.</p>
            </Panel>
          )}
          {unapproved > 0 && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Chùm có {unapproved} câu chưa duyệt. Chùm chỉ được đưa vào đề khi có đủ số câu ĐÃ DUYỆT theo
                ma trận (vd Văn cần chùm 5 câu).
              </span>
            </p>
          )}
        </div>
      </div>
    </>
  );
}

const EDITABLE = new Set(["DRAFT", "REJECTED", "APPROVED"]);

/** Cac cau trong chum theo thu tu + doi thu tu (sua truong clusterOrder cua tung cau). */
function ClusterPanel({ passage }: { passage: Passage }) {
  const qc = useQueryClient();
  const questions = passage.questions ?? [];
  const [reorder, setReorder] = React.useState(false);
  const [orders, setOrders] = React.useState<Record<number, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const start = () => {
    setOrders(Object.fromEntries(questions.map((q) => [q.id, String(q.clusterOrder ?? "")])));
    setError(null);
    setReorder(true);
  };

  const changed = questions.filter(
    (q) => orders[q.id] !== undefined && orders[q.id] !== String(q.clusterOrder ?? ""),
  );

  const saveOrder = async () => {
    setError(null);
    const values = questions.map((q) => orders[q.id] ?? "");
    if (values.some((v) => !/^\d+$/.test(v) || Number(v) < 1))
      return setError("Thứ tự trong chùm bắt đầu từ 1");
    if (new Set(values).size !== values.length) return setError("Thứ tự câu trong chùm đã được dùng");
    const locked = changed.filter((q) => !EDITABLE.has(q.status));
    if (locked.length)
      return setError(
        `Câu ${locked.map((q) => `#${q.id}`).join(", ")} đang chờ duyệt / ngừng lưu hành nên không đổi được thứ tự.`,
      );
    setSaving(true);
    try {
      // Doi cheo (vd 1 <-> 2) se trung tam thoi -> chuyen qua so tam truoc, roi dat so moi
      const details = await Promise.all(
        changed.map((q) => apiGet<QuestionDetail>(`/api/v1/admin/questions/${q.id}`)),
      );
      const put = (d: QuestionDetail, clusterOrder: number) =>
        apiPut<QuestionDetail>(`/api/v1/admin/questions/${d.id}`, {
          primaryTopicId: d.primaryTopicId,
          secondaryTopicIds: d.secondaryTopicIds,
          grade: d.grade,
          difficulty: d.difficulty,
          clusterOrder,
          stem: d.content.stem,
          options: d.content.options?.map((o) => o.content) ?? null,
          correctOption: d.content.correctOption,
          answerValue: d.content.answerValue,
          solution: d.content.solution,
          changeNote: null,
        } satisfies UpdateQuestionRequest);
      const maxOrder = Math.max(0, ...questions.map((q) => q.clusterOrder ?? 0), ...values.map(Number));
      for (const [i, d] of details.entries()) await put(d, maxOrder + 100 + i);
      for (const d of details) await put(d, Number(orders[d.id]));
      toast.success("Đã lưu thứ tự câu trong chùm");
      setReorder(false);
    } catch (e) {
      setError(isApiError(e) ? e.message : "Không lưu được thứ tự");
    } finally {
      setSaving(false);
      void qc.invalidateQueries({ queryKey: qbKeys.passage(passage.id) });
      void qc.invalidateQueries({ queryKey: qbKeys.lists });
    }
  };

  const sorted = [...questions].sort((a, b) => (a.clusterOrder ?? 0) - (b.clusterOrder ?? 0));

  return (
    <Panel
      title={`Các câu trong chùm (${questions.length})`}
      actions={
        <div className="flex gap-1.5">
          {questions.length > 1 && !reorder && (
            <Button variant="secondary" size="sm" className="h-8" onClick={start}>
              <ListOrdered /> Đổi thứ tự
            </Button>
          )}
          <Button asChild size="sm" className="h-8">
            <Link href={`/admin/cau-hoi/moi?passageId=${passage.id}`}>
              <Plus /> Thêm câu vào chùm
            </Link>
          </Button>
        </div>
      }
      bodyClassName="p-0"
    >
      {questions.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-slate-500">Chùm chưa có câu nào.</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {sorted.map((q: QuestionSummary) => (
            <li key={q.id} className="flex items-start gap-3 px-4 py-2.5 text-[13px]">
              {reorder ? (
                <input
                  aria-label={`Thứ tự của câu #${q.id}`}
                  inputMode="numeric"
                  value={orders[q.id] ?? ""}
                  disabled={!EDITABLE.has(q.status)}
                  title={!EDITABLE.has(q.status) ? "Câu đang chờ duyệt / ngừng lưu hành" : undefined}
                  onChange={(e) => setOrders((o) => ({ ...o, [q.id]: e.target.value.replace(/\D/g, "") }))}
                  className="h-8 w-12 shrink-0 rounded border border-slate-300 text-center font-semibold tabular-nums disabled:bg-slate-100"
                />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded bg-indigo-50 font-semibold text-indigo-700 tabular-nums">
                  #{q.clusterOrder}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/admin/cau-hoi/${q.id}`}
                    className="hover:text-primary font-medium text-slate-900 hover:underline"
                  >
                    Câu {q.id}
                  </Link>
                  <StatusBadge status={q.status} />
                </p>
                <div className={cn("mt-0.5 line-clamp-2 text-slate-600")}>
                  <Markdown inline>{q.stemPreview}</Markdown>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {reorder && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
          {error && (
            <p role="alert" className="mb-2 text-[13px] text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="h-8"
              onClick={() => setReorder(false)}
              disabled={saving}
            >
              Hủy
            </Button>
            <Button size="sm" className="h-8" onClick={saveOrder} disabled={saving || changed.length === 0}>
              {saving ? "Đang lưu…" : "Lưu thứ tự"}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
