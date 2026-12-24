"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, Plus, Scale, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ComingSoon,
  FormRow,
  Switch,
  TextArea,
  TextInput,
} from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTIES, DIFFICULTY_META } from "@/features/questionbank/config";
import type { Difficulty } from "@/features/questionbank/types";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useBlueprintDraft, useMarkDraftApplied } from "@/features/blueprint-ai/api";
import { proposalForEditor } from "@/features/blueprint-ai/lib";
import { useAdminBlueprint, useSaveBlueprint } from "../../api/admin";
import {
  EXAM_SUBJECTS,
  LEVEL_TARGET,
  levelDistribution,
  levelOff,
  part3Options,
  partQuestionCount,
  quotaQuestionCount,
  validateBlueprint,
  type PartDraft,
  type QuotaDraft,
} from "../../lib/blueprint-math";
import type { BlueprintAdmin, BlueprintRequest, ExamSubjectCode } from "../../types/admin";
import { partCountLabel, toDraftParts } from "./blueprint-list";

interface Draft {
  code: string;
  name: string;
  description: string;
  breakSeconds: string;
  isActive: boolean;
  parts: PartDraft[];
}

const newQuota = (subjectCode: ExamSubjectCode = "MATH"): QuotaDraft => ({
  subjectCode,
  kind: "SINGLE",
  questionType: null,
  difficulty: null,
  quantity: 1,
  clusterSize: null,
});

/** Ma tran de xuat tu ban nhap AI (BlueprintRequest) -> form. */
const fromRequest = (r: BlueprintRequest): Draft => ({
  code: r.code,
  name: r.name,
  description: r.description ?? "",
  breakSeconds: String(r.breakSeconds),
  isActive: r.isActive,
  parts: r.parts.map((p) => ({
    partNo: p.partNo,
    title: p.title,
    durationMinutes: p.durationMinutes,
    quotas: p.quotas.map((q) => ({
      subjectCode: q.subjectCode,
      kind: q.kind,
      questionType: q.questionType ?? null,
      difficulty: q.difficulty ?? null,
      quantity: q.quantity,
      clusterSize: q.clusterSize ?? null,
    })),
  })),
});

const fromBlueprint = (b: BlueprintAdmin | null): Draft =>
  b
    ? {
        code: b.code,
        name: b.name,
        description: b.description ?? "",
        breakSeconds: String(b.breakSeconds),
        isActive: b.isActive,
        parts: toDraftParts(b),
      }
    : {
        code: "",
        name: "",
        description: "",
        breakSeconds: "120",
        isActive: false,
        parts: [{ partNo: 1, title: "", durationMinutes: 60, quotas: [newQuota()] }],
      };

export function BlueprintScreen() {
  const raw = useParams<{ blueprintId: string }>().blueprintId;
  const id = raw === "moi" ? null : Number(raw) || null;
  const draftParam = useSearchParams().get("draft");
  const draftId = id ? null : Number(draftParam) || null;
  const bp = useAdminBlueprint(id);
  const aiDraft = useBlueprintDraft(draftId);
  // Giu ma tran de xuat lan dau doc duoc: sau khi luu, ban nhap chuyen APPLIED nhung form khong duoc mat
  const [seed, setSeed] = React.useState<BlueprintRequest | null>(null);
  const ready = draftId && aiDraft.data?.status === "READY" ? aiDraft.data : null;
  if (ready && !seed) setSeed(proposalForEditor(ready)); // cap nhat trong luc render (co dieu kien dung)
  if ((id && bp.isPending) || (draftId && aiDraft.isPending))
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-96" />
      </div>
    );
  if (id && (bp.isError || !bp.data))
    return (
      <div
        role="alert"
        className="mx-auto mt-10 max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center text-sm"
      >
        {isApiError(bp.error) ? bp.error.message : "Không tải được ma trận."}
        <Link href="/admin/ma-tran-de" className="text-primary mt-3 block hover:underline">
          Về danh sách ma trận
        </Link>
      </div>
    );
  return (
    <>
      {draftId && aiDraft.data && !seed && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900"
        >
          Bản nháp AI #{draftId} không còn ở trạng thái chờ duyệt — đang mở ma trận trống.
        </p>
      )}
      <BlueprintEditor
        key={id ?? (seed ? `draft-${draftId}` : "new")}
        blueprint={bp.data ?? null}
        seed={seed}
        draftId={seed ? draftId : null}
      />
    </>
  );
}

function BlueprintEditor({
  blueprint,
  seed = null,
  draftId = null,
}: {
  blueprint: BlueprintAdmin | null;
  seed?: BlueprintRequest | null;
  draftId?: number | null;
}) {
  const router = useRouter();
  const save = useSaveBlueprint(blueprint?.id ?? null);
  const markApplied = useMarkDraftApplied();
  const initial = React.useMemo(
    () => (seed ? fromRequest(seed) : fromBlueprint(blueprint)),
    [blueprint, seed],
  );
  const [d, setD] = React.useState<Draft>(initial);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const dirty = JSON.stringify(d) !== JSON.stringify(initial);
  useUnsavedGuard(dirty && !save.isPending);

  const breakSeconds = /^\d+$/.test(d.breakSeconds) ? Number(d.breakSeconds) : null;
  const checks = validateBlueprint({ code: d.code, name: d.name, breakSeconds, parts: d.parts });
  const valid = checks.every((c) => c.ok);
  const totalMinutes = d.parts.reduce((s, p) => s + (p.durationMinutes ?? 0), 0);

  const setPart = (i: number, patch: Partial<PartDraft>) =>
    setD((x) => ({ ...x, parts: x.parts.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setQuota = (pi: number, qi: number, patch: Partial<QuotaDraft>) =>
    setD((x) => ({
      ...x,
      parts: x.parts.map((p, k) =>
        k === pi
          ? {
              ...p,
              quotas: p.quotas.map((q, j) => {
                if (j !== qi) return q;
                const next = { ...q, ...patch };
                // Chum: khoa loai cau + muc do (= bat ky), bat buoc so cau moi chum; cau don: bo so cau moi chum
                if (next.kind === "CLUSTER")
                  Object.assign(next, {
                    questionType: null,
                    difficulty: null,
                    clusterSize: next.clusterSize ?? 5,
                  });
                else next.clusterSize = null;
                return next;
              }),
            }
          : p,
      ),
    }));

  const submit = () => {
    setServerError(null);
    if (!valid) {
      toast.error("Ma trận chưa hợp lệ — xem mục kiểm tra bên phải.");
      return;
    }
    const body: BlueprintRequest = {
      code: d.code.trim(),
      name: d.name.trim(),
      description: d.description.trim() || null,
      breakSeconds: breakSeconds!,
      isActive: d.isActive,
      parts: d.parts.map((p) => ({
        partNo: p.partNo,
        title: p.title.trim(),
        durationMinutes: p.durationMinutes!,
        quotas: p.quotas.map((q) => ({
          subjectCode: q.subjectCode,
          kind: q.kind,
          questionType: q.kind === "SINGLE" ? q.questionType : null,
          difficulty: q.kind === "SINGLE" ? q.difficulty : null,
          quantity: q.quantity!,
          clusterSize: q.kind === "CLUSTER" ? q.clusterSize : null,
        })),
      })),
    };
    save.mutate(body, {
      onSuccess: (b) => {
        toast.success(blueprint ? "Đã lưu ma trận" : `Đã tạo ma trận ${b.code}`);
        if (draftId) markApplied.mutate({ id: draftId, blueprintCode: b.code });
        setD(fromBlueprint(b));
        if (!blueprint) router.replace(`/admin/ma-tran-de/${b.id}`);
      },
      onError: (e) => {
        setServerError(isApiError(e) ? e.message : "Không lưu được ma trận");
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    });
  };

  return (
    <>
      <AdminPageHeader
        crumbs={[
          { label: "Ma trận đề", href: "/admin/ma-tran-de" },
          ...(draftId
            ? [{ label: `Bản nháp AI #${draftId}`, href: `/admin/ma-tran-de/ban-nhap/${draftId}` }]
            : []),
          { label: blueprint ? blueprint.code : "Ma trận mới" },
        ]}
        title={
          blueprint ? `Sửa ma trận ${blueprint.code}` : draftId ? "Ma trận mới từ đề thi" : "Ma trận đề mới"
        }
      />
      {blueprint?.fixed && (
        <p className="mb-4 rounded-lg border border-violet-200 bg-[#F5F3FF] px-4 py-2.5 text-[13px] text-violet-900">
          <b>Đề cố định:</b> học sinh nhận đúng các câu của đề gốc theo thứ tự, không bốc ngẫu nhiên. Định mức
          chỉ để đối chiếu số câu; chỉ bật “Đang dùng” được khi đủ câu và tất cả đã duyệt.
        </p>
      )}
      {draftId && (
        <p className="mb-4 rounded-lg border border-violet-200 bg-[#F5F3FF] px-4 py-2.5 text-[13px] text-violet-900">
          Đã điền sẵn từ bản nháp AI #{draftId}. Ma trận lưu ở trạng thái <b>Không dùng</b>; kiểm tra định mức
          rồi bật khi sẵn sàng.
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-5">
        <div className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {serverError}
            </div>
          )}

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-slate-600 uppercase">
              Thông tin chung
            </h2>
            <div className="grid grid-cols-[220px_minmax(0,1fr)_160px] gap-4">
              <FormRow id="bp-code" label="Mã" required hint="Chữ in hoa, số, gạch dưới; 3–50 ký tự">
                <TextInput
                  id="bp-code"
                  value={d.code}
                  maxLength={50}
                  className="font-mono uppercase"
                  aria-invalid={(d.code !== "" && !/^[A-Z0-9_]{3,50}$/.test(d.code)) || undefined}
                  onChange={(e) =>
                    setD((x) => ({ ...x, code: e.target.value.toUpperCase().replace(/\s/g, "_") }))
                  }
                  placeholder="HSA_FULL_2026"
                />
              </FormRow>
              <FormRow id="bp-name" label="Tên" required>
                <TextInput
                  id="bp-name"
                  value={d.name}
                  maxLength={255}
                  onChange={(e) => setD((x) => ({ ...x, name: e.target.value }))}
                />
              </FormRow>
              <FormRow id="bp-break" label="Nghỉ giữa phần (giây)" required>
                <TextInput
                  id="bp-break"
                  inputMode="numeric"
                  value={d.breakSeconds}
                  onChange={(e) => setD((x) => ({ ...x, breakSeconds: e.target.value.replace(/\D/g, "") }))}
                />
              </FormRow>
            </div>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_160px] items-end gap-4">
              <FormRow id="bp-desc" label="Mô tả">
                <TextArea
                  id="bp-desc"
                  rows={2}
                  value={d.description}
                  onChange={(e) => setD((x) => ({ ...x, description: e.target.value }))}
                />
              </FormRow>
              <label className="flex items-center gap-2 pb-2 text-[13px] text-slate-700">
                <Switch
                  checked={d.isActive}
                  onCheckedChange={(v) => setD((x) => ({ ...x, isActive: v }))}
                  label="Đang dùng"
                />{" "}
                Đang dùng
              </label>
            </div>
          </section>

          {d.parts.map((p, pi) => (
            <PartCard
              key={pi}
              part={p}
              canRemove={d.parts.length > 1 && pi === d.parts.length - 1}
              onChange={(patch) => setPart(pi, patch)}
              onQuota={(qi, patch) => setQuota(pi, qi, patch)}
              onAddQuota={() =>
                setPart(pi, { quotas: [...p.quotas, newQuota(p.quotas[p.quotas.length - 1]?.subjectCode)] })
              }
              onRemoveQuota={(qi) => setPart(pi, { quotas: p.quotas.filter((_, j) => j !== qi) })}
              onRemove={() => setD((x) => ({ ...x, parts: x.parts.slice(0, -1) }))}
            />
          ))}
          {d.parts.length < 3 && (
            <Button
              variant="secondary"
              className="h-10 w-full border-dashed"
              onClick={() =>
                setD((x) => ({
                  ...x,
                  parts: [
                    ...x.parts,
                    { partNo: x.parts.length + 1, title: "", durationMinutes: 60, quotas: [newQuota()] },
                  ],
                }))
              }
            >
              <Plus /> Thêm phần thi {d.parts.length + 1}
            </Button>
          )}
          <p className="text-xs text-slate-500">
            Sửa ma trận không ảnh hưởng câu đã phát trong các bài thi trước; phần chưa bắt đầu của bài đang
            làm sẽ dùng định mức mới.
          </p>
        </div>

        <aside className="sticky top-[72px] space-y-3 self-start">
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">Tóm tắt</h2>
            <dl className="mt-3 space-y-1.5 text-[13px]">
              {d.parts.map((p) => (
                <div key={p.partNo} className="flex justify-between gap-2">
                  <dt className="text-slate-600">Phần {p.partNo}</dt>
                  <dd className="tabular-nums">
                    {partCountLabel(p)} câu · {p.durationMinutes ?? 0}′
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-2 border-t border-slate-200 pt-1.5 font-semibold">
                <dt>Tổng thời gian</dt>
                <dd className="tabular-nums">{totalMinutes} phút</dd>
              </div>
            </dl>
            <ul className="mt-4 space-y-1.5 text-[12.5px]" aria-label="Kiểm tra hợp lệ">
              {checks.map((c) => (
                <li
                  key={c.label}
                  className={cn("flex items-start gap-1.5", c.ok ? "text-slate-600" : "text-red-600")}
                >
                  {c.ok ? (
                    <Check className="mt-0.5 size-3.5 shrink-0 text-green-600" aria-label="Đạt" />
                  ) : (
                    <X className="mt-0.5 size-3.5 shrink-0" aria-label="Chưa đạt" />
                  )}
                  {c.label}
                </li>
              ))}
            </ul>
            <Button className="mt-4 h-10 w-full" onClick={submit} disabled={save.isPending}>
              {save.isPending ? "Đang lưu…" : "Lưu ma trận"}
            </Button>
            {dirty && <p className="mt-2 text-center text-xs text-slate-500">Có thay đổi chưa lưu</p>}
          </section>
          <section className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
            <p className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Scale className="size-3.5" aria-hidden /> Tự cân đối mức độ
              </span>
              <ComingSoon />
            </p>
            <p className="mt-2 flex items-center justify-between gap-2">
              <span>Kiểm tra ngân hàng đủ câu để sinh đề</span>
              <ComingSoon />
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}

function PartCard({
  part: p,
  canRemove,
  onChange,
  onQuota,
  onAddQuota,
  onRemoveQuota,
  onRemove,
}: {
  part: PartDraft;
  canRemove: boolean;
  onChange: (patch: Partial<PartDraft>) => void;
  onQuota: (qi: number, patch: Partial<QuotaDraft>) => void;
  onAddQuota: () => void;
  onRemoveQuota: (qi: number) => void;
  onRemove: () => void;
}) {
  const dist = levelDistribution(p);
  const options = part3Options(p);
  const counts = options.map((o) => o.questionCount);
  const spread = counts.length ? Math.max(...counts) - Math.min(...counts) : 0;
  const cell =
    "h-8 w-full rounded border border-slate-300 bg-white px-1.5 text-[13px] focus-visible:border-primary focus-visible:outline-none disabled:bg-slate-100 disabled:text-slate-400";

  return (
    <section className="rounded-lg border border-slate-200 bg-white" aria-label={`Phần thi ${p.partNo}`}>
      <div className="flex items-end gap-3 border-b border-slate-200 p-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
          {p.partNo}
        </span>
        <FormRow id={`part-${p.partNo}-title`} label="Tên phần" required className="flex-1">
          <TextInput
            id={`part-${p.partNo}-title`}
            value={p.title}
            maxLength={255}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </FormRow>
        <FormRow id={`part-${p.partNo}-dur`} label="Thời lượng (phút)" required className="w-36">
          <TextInput
            id={`part-${p.partNo}-dur`}
            inputMode="numeric"
            value={p.durationMinutes ?? ""}
            onChange={(e) =>
              onChange({ durationMinutes: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })
            }
          />
        </FormRow>
        {canRemove && (
          <Button variant="ghost" size="sm" className="h-9 text-red-600 hover:bg-red-50" onClick={onRemove}>
            <Trash2 /> Bỏ phần
          </Button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr>
              <th scope="col" className="px-3 py-2">
                Môn
              </th>
              <th scope="col" className="px-2 py-2">
                Kiểu
              </th>
              <th scope="col" className="px-2 py-2">
                Loại câu
              </th>
              <th scope="col" className="px-2 py-2">
                Mức độ
              </th>
              <th scope="col" className="w-20 px-2 py-2">
                Số lượng
              </th>
              <th scope="col" className="w-24 px-2 py-2">
                Câu / chùm
              </th>
              <th scope="col" className="w-20 px-2 py-2 text-right">
                Thành câu
              </th>
              <th scope="col" className="w-10 px-2 py-2">
                <span className="sr-only">Xóa</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {p.quotas.map((q, qi) => {
              const badQty = q.quantity == null || q.quantity < 1 || q.quantity > 200;
              const badCluster =
                q.kind === "CLUSTER" && (q.clusterSize == null || q.clusterSize < 2 || q.clusterSize > 10);
              const label = `dòng ${qi + 1} phần ${p.partNo}`;
              return (
                <tr key={qi} className="border-t border-slate-100">
                  <td className="px-3 py-1.5">
                    <select
                      aria-label={`Môn, ${label}`}
                      className={cell}
                      value={q.subjectCode}
                      onChange={(e) => onQuota(qi, { subjectCode: e.target.value as ExamSubjectCode })}
                    >
                      {EXAM_SUBJECTS.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      aria-label={`Kiểu, ${label}`}
                      className={cell}
                      value={q.kind}
                      onChange={(e) => onQuota(qi, { kind: e.target.value as QuotaDraft["kind"] })}
                    >
                      <option value="SINGLE">Câu đơn</option>
                      <option value="CLUSTER">Chùm</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      aria-label={`Loại câu, ${label}`}
                      className={cell}
                      disabled={q.kind === "CLUSTER"}
                      value={q.questionType ?? ""}
                      onChange={(e) =>
                        onQuota(qi, { questionType: (e.target.value || null) as QuotaDraft["questionType"] })
                      }
                    >
                      <option value="">Bất kỳ</option>
                      <option value="MCQ_4">Trắc nghiệm</option>
                      <option value="FILL_IN">Điền</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      aria-label={`Mức độ, ${label}`}
                      className={cell}
                      disabled={q.kind === "CLUSTER"}
                      value={q.difficulty ?? ""}
                      onChange={(e) =>
                        onQuota(qi, { difficulty: (e.target.value || null) as Difficulty | null })
                      }
                    >
                      <option value="">Bất kỳ</option>
                      {DIFFICULTIES.map((x) => (
                        <option key={x} value={x}>
                          {DIFFICULTY_META[x].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      aria-label={`Số lượng, ${label}`}
                      inputMode="numeric"
                      aria-invalid={badQty || undefined}
                      className={cn(cell, "text-right tabular-nums aria-invalid:border-red-500")}
                      value={q.quantity ?? ""}
                      onChange={(e) =>
                        onQuota(qi, {
                          quantity: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null,
                        })
                      }
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      aria-label={`Số câu mỗi chùm, ${label}`}
                      inputMode="numeric"
                      disabled={q.kind !== "CLUSTER"}
                      aria-invalid={badCluster || undefined}
                      className={cn(cell, "text-right tabular-nums aria-invalid:border-red-500")}
                      value={q.kind === "CLUSTER" ? (q.clusterSize ?? "") : ""}
                      placeholder={q.kind === "CLUSTER" ? "2–10" : "—"}
                      onChange={(e) =>
                        onQuota(qi, {
                          clusterSize: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null,
                        })
                      }
                    />
                  </td>
                  <td className="px-2 py-1.5 text-right font-semibold tabular-nums">
                    {quotaQuestionCount(q)}
                  </td>
                  <td className="px-2 py-1.5">
                    <button
                      type="button"
                      aria-label={`Xóa ${label}`}
                      onClick={() => onRemoveQuota(qi)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50">
              <td colSpan={6} className="px-3 py-2">
                <Button variant="ghost" size="sm" className="h-7" onClick={onAddQuota}>
                  <Plus /> Thêm định mức
                </Button>
              </td>
              <td
                className="px-2 py-2 text-right font-bold tabular-nums"
                title={
                  options.length
                    ? `Tổng mọi định mức: ${partQuestionCount(p)}; học sinh chỉ làm 1 tổ hợp`
                    : undefined
                }
              >
                {options.length ? (
                  <>
                    {partCountLabel(p)}
                    <span className="block text-[10px] font-normal text-slate-500">/ tổ hợp</span>
                  </>
                ) : (
                  partQuestionCount(p)
                )}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="grid gap-4 border-t border-slate-200 p-4 lg:grid-cols-2">
        <LevelBar dist={dist} />
        {options.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-600">
              Tổ hợp học sinh sẽ thấy ({options.length})
            </p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12.5px]">
              {options.map((o) => (
                <li key={o.code} className="flex justify-between gap-2">
                  <span className="truncate">
                    <span className="font-mono text-slate-500">{o.code}</span>{" "}
                    {o.label.replace(" (TỰ CHỌN)", "")}
                  </span>
                  <span className="shrink-0 text-slate-600 tabular-nums">{o.questionCount} câu</span>
                </li>
              ))}
            </ul>
            {spread > 5 && (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-orange-700">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Các tổ hợp lệch nhau {spread} câu — học sinh chọn tổ hợp khác nhau sẽ làm số câu khác nhau
                đáng kể.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** Thanh ti le theo cap HSA voi vach muc tieu 20/60/20; lech thi chu cam. */
function LevelBar({ dist }: { dist: ReturnType<typeof levelDistribution> }) {
  const segs = [
    { label: "Cấp 1 · NB", pct: dist.p1, n: dist.l1, target: LEVEL_TARGET[0], color: "bg-blue-300" },
    { label: "Cấp 2 · TH+VD", pct: dist.p2, n: dist.l2, target: LEVEL_TARGET[1], color: "bg-blue-500" },
    { label: "Cấp 3 · VDC", pct: dist.p3, n: dist.l3, target: LEVEL_TARGET[2], color: "bg-blue-800" },
  ];
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-600">
        Tỉ lệ theo cấp HSA (mục tiêu 20 / 60 / 20)
      </p>
      {dist.classified === 0 ? (
        <p className="text-xs text-slate-500">Chưa có định mức câu đơn nào gán mức độ cụ thể.</p>
      ) : (
        <>
          <div
            className="relative flex h-3 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={segs.map((s) => `${s.label} ${Math.round(s.pct)}%`).join(", ")}
          >
            {segs.map((s) => (
              <div key={s.label} className={s.color} style={{ width: `${s.pct}%` }} />
            ))}
            <span className="absolute inset-y-0 left-[20%] w-px bg-slate-900/60" aria-hidden />
            <span className="absolute inset-y-0 left-[80%] w-px bg-slate-900/60" aria-hidden />
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
            {segs.map((s) => (
              <li
                key={s.label}
                className={cn(
                  "tabular-nums",
                  levelOff(s.pct, s.target) ? "font-semibold text-orange-600" : "text-slate-600",
                )}
              >
                {s.label}: {Math.round(s.pct)}% ({s.n})
              </li>
            ))}
          </ul>
        </>
      )}
      {dist.any > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          {dist.any} câu không gán mức độ (chùm / bất kỳ) — không tính vào tỉ lệ.
        </p>
      )}
    </div>
  );
}
