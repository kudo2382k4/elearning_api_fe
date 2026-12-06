"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, History, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ComingSoon,
  FormRow,
  Panel,
  Segmented,
  SmallSelect,
  TextInput,
} from "@/components/admin/admin-ui";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Button } from "@/components/ui/button";
import { confirmLeave, useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { apiPost } from "@/lib/api/client";
import { isApiError } from "@/lib/api/types";
import { normalizeFillIn } from "@/lib/fillin/normalize";
import { cn } from "@/lib/utils/cn";
import { qbKeys, useCreateQuestion, usePassages, useUpdateQuestion } from "../../api";
import { useQueryClient } from "@tanstack/react-query";
import { DIFFICULTIES, DIFFICULTY_META, GRADES, OPTION_LABELS } from "../../config";
import { useTopicIndex } from "../../hooks/use-topic-index";
import {
  emptyForm,
  formFromDetail,
  SERVER_FIELD,
  validateForm,
  type FieldKey,
  type QuestionForm,
} from "../../schemas";
import type {
  CreateQuestionRequest,
  Difficulty,
  OptionLabel,
  QuestionDetail,
  UpdateQuestionRequest,
} from "../../types";
import { StatusBadge } from "./badges";
import { PassageBlock, QuestionContentView } from "./question-content-view";
import { TopicPicker } from "./topic-picker";

const AUTOSAVE_MS = 5000;
const draftKey = (id: number | null) => `qb-draft:${id ?? "new"}`;

const readDraft = (key: string): { form: QuestionForm; savedAt: number } | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const writeDraft = (key: string, form: QuestionForm | null) => {
  try {
    if (form) localStorage.setItem(key, JSON.stringify({ form, savedAt: Date.now() }));
    else localStorage.removeItem(key);
  } catch {
    // bo qua (che do rieng tu)
  }
};

/**
 * Trang soan / sua cau hoi (C4): form trai 60%, xem truoc dinh phai 40%. Tu luu nhap cuc bo moi 5 giay,
 * chan roi trang khi chua luu, loi may chu gan vao truong theo ma loi.
 */
export function QuestionEditor({
  question,
  initialPassageId,
}: {
  question?: QuestionDetail;
  initialPassageId?: number | null;
}) {
  const router = useRouter();
  const editing = !!question;
  const id = question?.id ?? null;
  const index = useTopicIndex();
  const create = useCreateQuestion();
  const update = useUpdateQuestion(id ?? 0);
  const qc = useQueryClient();

  const initial = React.useMemo(
    () => (question ? formFromDetail(question) : emptyForm(initialPassageId ?? null)),
    [question, initialPassageId],
  );
  const [form, setForm] = React.useState<QuestionForm>(initial);
  const [errors, setErrors] = React.useState<Partial<Record<FieldKey, string>>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [restore, setRestore] = React.useState<{ form: QuestionForm; savedAt: number } | null>(null);
  const [saving, setSaving] = React.useState<null | "draft" | "submit">(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const key = draftKey(id);

  useUnsavedGuard(dirty && !saving);

  // Hoi khoi phuc ban dang soan do (neu khac ban hien tai)
  React.useEffect(() => {
    const d = readDraft(key);
    if (d && JSON.stringify(d.form) !== JSON.stringify(initial)) setRestore(d);
  }, [key, initial]);

  // Tu luu cuc bo moi 5 giay khi co thay doi
  const formRef = React.useRef(form);
  React.useEffect(() => {
    formRef.current = form;
  });
  React.useEffect(() => {
    if (!dirty) return;
    const t = window.setInterval(() => writeDraft(key, formRef.current), AUTOSAVE_MS);
    return () => window.clearInterval(t);
  }, [dirty, key]);

  const set = <K extends keyof QuestionForm>(k: K, v: QuestionForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    const fk: FieldKey | null =
      k === "questionType"
        ? "type"
        : k === "clusterOrder" || k === "passageId"
          ? "passage"
          : k === "correctOption"
            ? "options"
            : (k as FieldKey);
    if (fk && errors[fk]) setErrors((e) => ({ ...e, [fk]: undefined }));
  };

  const primary = form.primaryTopicId ? index.byId.get(form.primaryTopicId) : undefined;
  const passagesQ = usePassages(primary?.subject.id, 1, 100);
  const selectedPassage = passagesQ.data?.items.find((p) => p.id === form.passageId);
  // Mon suy ra tu chuyen de chinh; neu chua chon chuyen de ma da chon ngu lieu -> theo mon cua ngu lieu
  const subjectId = primary?.subject.id ?? selectedPassage?.subjectId ?? null;

  const buildBody = (): CreateQuestionRequest => ({
    questionType: form.questionType,
    primaryTopicId: form.primaryTopicId!,
    secondaryTopicIds: form.secondaryTopicIds,
    grade: form.grade!,
    difficulty: form.difficulty!,
    passageId: form.passageId,
    clusterOrder: form.clusterOrder ? Number(form.clusterOrder) : null,
    stem: form.stem,
    options: form.questionType === "MCQ_4" ? [...form.options] : null,
    correctOption: form.questionType === "MCQ_4" ? form.correctOption : null,
    answerValue: form.questionType === "FILL_IN" ? form.answerValue.trim() : null,
    solution: form.solution.trim() || null,
  });

  const save = async (mode: "draft" | "submit") => {
    setServerError(null);
    const errs = validateForm(form);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      toast.error("Còn trường chưa hợp lệ, vui lòng kiểm tra lại.");
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")?.focus(),
      );
      return;
    }
    setSaving(mode);
    try {
      let saved: QuestionDetail;
      if (editing) {
        const full = buildBody();
        const body: UpdateQuestionRequest = {
          primaryTopicId: full.primaryTopicId,
          secondaryTopicIds: full.secondaryTopicIds,
          grade: full.grade,
          difficulty: full.difficulty,
          clusterOrder: full.clusterOrder,
          stem: full.stem,
          options: full.options,
          correctOption: full.correctOption,
          answerValue: full.answerValue,
          solution: full.solution,
          changeNote: form.changeNote.trim() || null,
        };
        if (!question!.passageId) delete body.clusterOrder;
        saved = await update.mutateAsync(body);
      } else {
        saved = await create.mutateAsync(buildBody());
      }
      writeDraft(key, null);
      if (mode === "submit" && (saved.status === "DRAFT" || saved.status === "REJECTED")) {
        try {
          await apiPost(`/api/v1/admin/questions/${saved.id}/submit-review`);
          void qc.invalidateQueries({ queryKey: qbKeys.all });
          toast.success(`Đã lưu và gửi duyệt câu #${saved.id}`);
        } catch (e) {
          toast.error(
            `Đã lưu câu #${saved.id} nhưng chưa gửi duyệt được: ${isApiError(e) ? e.message : "lỗi không xác định"}`,
          );
        }
      } else if (editing && question!.status === "APPROVED") {
        toast.success(
          saved.currentVersion > question!.currentVersion
            ? `Đã tạo phiên bản mới v${saved.currentVersion}`
            : "Đã lưu phân loại (không đổi nội dung nên không tạo phiên bản mới)",
        );
      } else {
        toast.success(editing ? `Đã lưu câu #${saved.id}` : `Đã tạo câu #${saved.id} (nháp)`);
      }
      setForm(formFromDetail(saved)); // tranh canh bao roi trang
      router.push(`/admin/cau-hoi/${saved.id}`);
    } catch (e) {
      setSaving(null);
      if (isApiError(e)) {
        const field = SERVER_FIELD[e.code];
        if (field) {
          setErrors((x) => ({ ...x, [field]: e.message }));
          requestAnimationFrame(() =>
            document
              .getElementById(`field-${field}`)
              ?.scrollIntoView({ block: "center", behavior: "smooth" }),
          );
        } else setServerError(e.message);
        toast.error(e.message);
      } else {
        setServerError("Không lưu được, vui lòng thử lại.");
      }
      return;
    }
  };

  const approvedEdit = editing && question!.status === "APPROVED";
  const normalized =
    form.questionType === "FILL_IN" && form.answerValue.trim() ? normalizeFillIn(form.answerValue) : null;
  const err = (k: FieldKey) => errors[k];

  return (
    <div className="pb-20">
      <AdminPageHeader
        crumbs={[
          { label: "Ngân hàng câu hỏi", href: "/admin/cau-hoi" },
          ...(editing
            ? [{ label: `Câu #${id}`, href: `/admin/cau-hoi/${id}` }, { label: "Sửa" }]
            : [{ label: "Soạn câu mới" }]),
        ]}
        title={
          editing ? (
            <>
              Sửa câu #{id} <StatusBadge status={question!.status} />
              <span className="font-mono text-sm font-normal text-slate-500">
                v{question!.currentVersion}
              </span>
            </>
          ) : (
            "Soạn câu hỏi mới"
          )
        }
      />

      {restore && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-[13px] text-blue-900"
        >
          <History className="size-4" aria-hidden />
          <span className="flex-1">
            Có bản đang soạn dở lưu trên máy này lúc {new Date(restore.savedAt).toLocaleString("vi-VN")}. Khôi
            phục bản đang soạn dở?
          </span>
          <Button size="sm" className="h-8" onClick={() => (setForm(restore.form), setRestore(null))}>
            Khôi phục
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-8"
            onClick={() => (writeDraft(key, null), setRestore(null))}
          >
            Bỏ bản nháp
          </Button>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5">
        <div className="space-y-4">
          {approvedEdit && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-[13px] text-amber-900">
              <p className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  Câu này đã được duyệt và có thể đã nằm trong bài thi. Sửa nội dung sẽ tạo{" "}
                  <strong>phiên bản mới (v{question!.currentVersion + 1})</strong>; phiên bản cũ được giữ để
                  tái hiện bài thi đã làm. Đổi đáp án sẽ được ghi là <strong>SỬA ĐÁP ÁN</strong>. Chỉ đổi phân
                  loại (chuyên đề, lớp, mức độ) thì không tạo phiên bản mới.
                </span>
              </p>
              <FormRow
                id="field-changeNote"
                label="Ghi chú thay đổi"
                error={err("changeNote")}
                className="mt-3"
              >
                <TextInput
                  id="field-changeNote"
                  value={form.changeNote}
                  maxLength={500}
                  onChange={(e) => set("changeNote", e.target.value)}
                  placeholder="Vd: sửa lỗi chính tả phương án C"
                  className="bg-white"
                />
              </FormRow>
            </div>
          )}
          {editing && question!.status === "REJECTED" && question!.reviewNote && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-900">
              <p className="font-semibold">Lý do bị từ chối</p>
              <p className="mt-0.5">{question!.reviewNote}</p>
              <p className="mt-1.5 text-xs text-red-700">Lưu xong câu sẽ về trạng thái Nháp.</p>
            </div>
          )}
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800"
            >
              {serverError}
            </div>
          )}

          <Panel title="1. Loại câu">
            <Segmented
              label="Loại câu"
              value={form.questionType}
              disabled={editing}
              onChange={(v) => set("questionType", v)}
              options={[
                { value: "MCQ_4", label: "Trắc nghiệm 4 phương án" },
                { value: "FILL_IN", label: "Điền đáp án" },
              ]}
            />
            {editing && <p className="mt-2 text-xs text-slate-500">Không đổi được loại câu sau khi tạo.</p>}
          </Panel>

          <Panel title="2. Phân loại">
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4">
              <FormRow
                id="field-primaryTopicId"
                label="Chuyên đề chính"
                required
                error={err("primaryTopicId")}
              >
                <div className="flex items-center gap-2">
                  <TopicPicker
                    id="field-primaryTopicId"
                    index={index}
                    className="min-w-0 flex-1"
                    value={form.primaryTopicId ? [form.primaryTopicId] : []}
                    subjectId={
                      selectedPassage?.subjectId ??
                      (editing && question!.passageId ? question!.subjectId : undefined)
                    }
                    invalid={!!err("primaryTopicId")}
                    describedBy={err("primaryTopicId") ? "field-primaryTopicId-error" : undefined}
                    onChange={(ids) => {
                      const nid = ids[0] ?? null;
                      const nextSubject = nid ? index.byId.get(nid)?.subject.id : undefined;
                      setForm((f) => ({
                        ...f,
                        primaryTopicId: nid,
                        // doi mon -> bo chuyen de phu khac mon
                        secondaryTopicIds: f.secondaryTopicIds.filter(
                          (s) => s !== nid && index.byId.get(s)?.subject.id === nextSubject,
                        ),
                      }));
                      setErrors((e) => ({ ...e, primaryTopicId: undefined }));
                    }}
                  />
                  {primary && (
                    <span
                      className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                      title="Môn suy ra từ chuyên đề chính"
                    >
                      {primary.subject.name}
                    </span>
                  )}
                </div>
              </FormRow>
              <FormRow
                id="field-secondaryTopicIds"
                label="Chuyên đề phụ"
                error={err("secondaryTopicIds")}
                hint="Tùy chọn, tối đa 5, cùng môn với chuyên đề chính."
              >
                <TopicPicker
                  id="field-secondaryTopicIds"
                  index={index}
                  multiple
                  max={5}
                  value={form.secondaryTopicIds}
                  exclude={form.primaryTopicId ? [form.primaryTopicId] : []}
                  subjectId={subjectId ?? -1}
                  placeholder={subjectId ? "Thêm chuyên đề phụ" : "Chọn chuyên đề chính trước"}
                  onChange={(ids) => set("secondaryTopicIds", ids)}
                />
              </FormRow>
            </div>
            {form.secondaryTopicIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.secondaryTopicIds.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pr-1 pl-2.5 text-xs text-slate-700"
                  >
                    {index.byId.get(t)?.name ?? `#${t}`}
                    <button
                      type="button"
                      aria-label={`Bỏ chuyên đề phụ ${index.byId.get(t)?.name ?? t}`}
                      onClick={() =>
                        set(
                          "secondaryTopicIds",
                          form.secondaryTopicIds.filter((x) => x !== t),
                        )
                      }
                      className="rounded-full p-0.5 hover:bg-slate-200"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-4">
              <FormRow id="field-grade" label="Lớp" required error={err("grade")}>
                <Segmented
                  label="Lớp"
                  value={form.grade ? String(form.grade) : ""}
                  onChange={(v) => set("grade", Number(v))}
                  options={GRADES.map((g) => ({ value: String(g), label: `Lớp ${g}` }))}
                />
              </FormRow>
              <FormRow id="field-difficulty" label="Mức độ" required error={err("difficulty")}>
                <SmallSelect
                  id="field-difficulty"
                  value={form.difficulty ?? ""}
                  aria-invalid={!!err("difficulty") || undefined}
                  onChange={(e) => set("difficulty", (e.target.value || null) as Difficulty | null)}
                >
                  <option value="">Chọn mức độ</option>
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_META[d].label}
                    </option>
                  ))}
                </SmallSelect>
              </FormRow>
            </div>
          </Panel>

          <Panel title="3. Ngữ liệu chùm">
            <div id="field-passage" className="grid grid-cols-[minmax(0,1fr)_160px] gap-4">
              <FormRow
                id="field-passageId"
                label="Ngữ liệu"
                error={err("passage")}
                hint={
                  editing
                    ? "Không đổi được ngữ liệu sau khi tạo."
                    : "Tùy chọn. Chỉ hiện ngữ liệu cùng môn với chuyên đề chính."
                }
              >
                <SmallSelect
                  id="field-passageId"
                  value={form.passageId ?? ""}
                  disabled={editing}
                  aria-invalid={!!err("passage") || undefined}
                  onChange={(e) => set("passageId", e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Không thuộc chùm (câu đơn)</option>
                  {form.passageId && !passagesQ.data?.items.some((p) => p.id === form.passageId) && (
                    <option value={form.passageId}>Ngữ liệu #{form.passageId}</option>
                  )}
                  {(passagesQ.data?.items ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} · {p.title ?? "(không tiêu đề)"}
                    </option>
                  ))}
                </SmallSelect>
              </FormRow>
              <FormRow id="field-clusterOrder" label="Thứ tự trong chùm" hint="Để trống = xếp cuối">
                <TextInput
                  id="field-clusterOrder"
                  inputMode="numeric"
                  value={form.clusterOrder}
                  disabled={!form.passageId}
                  onChange={(e) => set("clusterOrder", e.target.value.replace(/\D/g, ""))}
                />
              </FormRow>
            </div>
          </Panel>

          <Panel title="4. Đề bài">
            <FormRow id="field-stem" label="Đề bài" required error={err("stem")}>
              {form.passageId && (
                <div className="mb-2">
                  <PassageBlock
                    passageId={form.passageId}
                    clusterOrder={form.clusterOrder ? Number(form.clusterOrder) : null}
                  />
                </div>
              )}
              <MarkdownEditor
                id="field-stem"
                value={form.stem}
                onChange={(v) => set("stem", v)}
                invalid={!!err("stem")}
                describedBy={err("stem") ? "field-stem-error" : undefined}
                placeholder="Nhập đề bài. Công thức: $x^2$ trong dòng, $$...$$ cho khối."
              />
            </FormRow>
          </Panel>

          <Panel title={form.questionType === "MCQ_4" ? "5. Phương án" : "5. Đáp án"}>
            {form.questionType === "MCQ_4" ? (
              <fieldset
                id="field-options"
                aria-describedby={err("options") ? "field-options-error" : undefined}
              >
                <legend className="mb-2 text-xs text-slate-500">
                  Chọn nút tròn bên trái để đánh dấu đáp án đúng.
                </legend>
                <div className="space-y-2.5">
                  {OPTION_LABELS.map((label, i) => {
                    const correct = form.correctOption === label;
                    return (
                      <div
                        key={label}
                        className={cn(
                          "flex items-start gap-2 rounded-md p-1.5",
                          correct && "bg-green-50 ring-1 ring-green-500",
                        )}
                      >
                        <label className="flex shrink-0 cursor-pointer flex-col items-center gap-1 pt-1.5">
                          <input
                            type="radio"
                            name="correct"
                            className="size-4 accent-green-600"
                            checked={correct}
                            onChange={() => set("correctOption", label as OptionLabel)}
                            aria-label={`Đáp án đúng là ${label}`}
                          />
                          <span
                            className={cn("text-sm font-bold", correct ? "text-green-700" : "text-slate-600")}
                          >
                            {label}
                          </span>
                        </label>
                        <MarkdownEditor
                          id={`field-option-${label}`}
                          label={`Phương án ${label}`}
                          compact
                          preview="below"
                          className="min-w-0 flex-1"
                          value={form.options[i]!}
                          invalid={!!err("options") && !form.options[i]!.trim()}
                          onChange={(v) => {
                            const next = [...form.options] as QuestionForm["options"];
                            next[i] = v;
                            set("options", next);
                          }}
                          placeholder={`Nội dung phương án ${label}`}
                        />
                      </div>
                    );
                  })}
                </div>
                {err("options") && (
                  <p id="field-options-error" role="alert" className="mt-2 text-[13px] text-red-600">
                    {err("options")}
                  </p>
                )}
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                  Trộn phương án khi phát đề <ComingSoon />
                </p>
              </fieldset>
            ) : (
              <FormRow id="field-answerValue" label="Đáp án" required error={err("answerValue")}>
                <TextInput
                  id="field-answerValue"
                  value={form.answerValue}
                  maxLength={100}
                  className="max-w-60 font-mono"
                  aria-invalid={
                    !!err("answerValue") || (!!form.answerValue.trim() && !normalized) || undefined
                  }
                  aria-describedby="field-answerValue-preview"
                  onChange={(e) => set("answerValue", e.target.value)}
                  placeholder="Vd: 0,5 hoặc 1/2"
                />
                {form.answerValue.trim() && !err("answerValue") && (
                  <p
                    id="field-answerValue-preview"
                    aria-live="polite"
                    className={cn("text-[13px]", normalized ? "text-green-700" : "text-red-600")}
                  >
                    {normalized ? (
                      <>
                        Sẽ lưu thành: <strong className="font-mono">{normalized}</strong>
                        {equivalents(normalized)}
                      </>
                    ) : (
                      "Đáp án câu điền phải là một số: số nguyên, số thập phân (0.5 hoặc 0,5) hoặc phân số (1/2)"
                    )}
                  </p>
                )}
              </FormRow>
            )}
          </Panel>

          <Panel
            title="6. Lời giải chi tiết"
            actions={
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <Sparkles className="size-3.5" aria-hidden /> Gợi ý lời giải bằng AI <ComingSoon />
              </span>
            }
          >
            <MarkdownEditor
              id="field-solution"
              label="Lời giải chi tiết"
              value={form.solution}
              onChange={(v) => set("solution", v)}
              placeholder="Trình bày các bước giải, có thể dùng công thức và bảng."
            />
          </Panel>
        </div>

        <aside className="sticky top-[72px] self-start">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
              <h2 className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">Xem trước</h2>
              <span className="text-xs text-slate-400">như học sinh thấy (kèm đáp án để kiểm tra)</span>
            </div>
            <div className="max-h-[calc(100dvh-170px)] overflow-y-auto p-4">
              <QuestionContentView
                type={form.questionType}
                passageId={form.passageId}
                clusterOrder={form.clusterOrder ? Number(form.clusterOrder) : null}
                content={{
                  stem: form.stem,
                  options: OPTION_LABELS.map((l, i) => ({ label: l, content: form.options[i]! })),
                  correctOption: form.correctOption,
                  answerValue: form.questionType === "FILL_IN" ? normalized : null,
                  solution: form.solution,
                }}
              />
            </div>
          </div>
        </aside>
      </div>

      <div className="fixed right-0 bottom-0 left-[232px] z-20 border-t border-slate-200 bg-white/95 px-6 py-3 backdrop-blur xl:px-8">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">
            {dirty ? "Có thay đổi chưa lưu · tự lưu bản nháp trên máy mỗi 5 giây" : "Không có thay đổi"}
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="h-9"
              onClick={() =>
                confirmLeave(dirty) &&
                (writeDraft(key, null), router.push(editing ? `/admin/cau-hoi/${id}` : "/admin/cau-hoi"))
              }
            >
              Hủy
            </Button>
            {approvedEdit ? (
              <Button size="sm" className="h-9" disabled={!!saving} onClick={() => save("draft")}>
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-9"
                  disabled={!!saving}
                  onClick={() => save("draft")}
                >
                  {saving === "draft" ? "Đang lưu…" : "Lưu nháp"}
                </Button>
                <Button size="sm" className="h-9" disabled={!!saving} onClick={() => save("submit")}>
                  {saving === "submit" ? "Đang lưu…" : "Lưu & gửi duyệt"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Goi y cac cach hoc sinh nhap van duoc tinh dung. */
function equivalents(canonical: string) {
  const out = new Set<string>();
  if (/^-?\d+\.\d+$/.test(canonical)) {
    out.add(canonical.replace(".", ","));
    if (canonical.startsWith("0.")) out.add(canonical.slice(1));
    const [, frac = ""] = canonical.split(".");
    const den = 10 ** frac.length;
    const numr = Math.round(Number(canonical) * den);
    const g = gcd(Math.abs(numr), den);
    out.add(`${numr / g}/${den / g}`);
  } else if (/^-?\d+\/\d+$/.test(canonical)) {
    const [n, d] = canonical.split("/").map(Number);
    out.add(`${n! * 2}/${d! * 2}`);
  } else {
    out.add(`${canonical},0`);
  }
  out.delete(canonical);
  const list = [...out].slice(0, 3);
  return list.length ? ` (học sinh nhập ${[canonical, ...list].join(" · ")} đều được tính đúng)` : "";
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
