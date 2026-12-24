"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, Library, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, ConfirmDialog, SmallSelect, Switch, TextInput } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EXAM_SUBJECTS } from "@/features/exam/lib/blueprint-math";
import type { ExamSubjectCode } from "@/features/exam/types/admin";
import { DIFFICULTIES, DIFFICULTY_META } from "@/features/questionbank/config";
import type { Difficulty } from "@/features/questionbank/types";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { cn } from "@/lib/utils/cn";
import {
  errorMessage,
  useBlueprintDraft,
  useDiscardBlueprintDraft,
  useRetryBlueprintDraft,
  useUpdateBlueprintDraft,
} from "../api";
import {
  draftStatusLabel,
  flaggedRows,
  groupByPart,
  LEVEL_META,
  LOW_CONFIDENCE,
  partTotal,
  proposalTotal,
  quotaCount,
  rowFlag,
  rowKey,
  sortWarnings,
  SUBJECT_LABEL,
  TYPE_LABEL,
} from "../lib";
import type { BlueprintDraft, BlueprintOptions, InventoryItem, InventoryType } from "../types";
import { FixedExamPanel } from "./fixed-exam-panel";
import { SplitToBankDialog } from "./split-to-bank-dialog";

const TYPES: InventoryType[] = ["MCQ_4", "FILL_IN", "OTHER"];

export function BlueprintDraftScreen() {
  const id = Number(useParams<{ draftId: string }>().draftId) || null;
  const q = useBlueprintDraft(id);
  if (q.isPending)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-96" />
      </div>
    );
  if (q.isError || !q.data)
    return (
      <div role="alert" className="mx-auto mt-10 max-w-lg rounded-lg border bg-white p-6 text-center text-sm">
        {errorMessage(q.error, "Không tải được bản nháp ma trận.")}
        <Link href="/admin/ma-tran-de" className="text-primary mt-3 block hover:underline">
          Về danh sách ma trận
        </Link>
      </div>
    );
  // key theo lan cap nhat: luu xong -> form nhan lai bang ke da chuan hoa tu may chu
  return <DraftView key={`${q.data.id}-${q.data.status}-${q.data.updatedAt}`} draft={q.data} />;
}

function DraftView({ draft }: { draft: BlueprintDraft }) {
  const header = (
    <AdminPageHeader
      crumbs={[{ label: "Ma trận đề", href: "/admin/ma-tran-de" }, { label: `Bản nháp từ AI #${draft.id}` }]}
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="size-5 text-[#7C3AED]" aria-hidden />
          {draft.proposal?.name ?? draft.hintName ?? `Phân tích đề “${draft.documentTitle}”`}
        </span>
      }
      meta={
        <span className="text-[13px] text-slate-600">
          Đề “{draft.documentTitle}” · {draftStatusLabel[draft.status]}
        </span>
      }
    />
  );
  if (draft.status === "READY") return <ReadyView draft={draft} header={header} />;
  return (
    <>
      {header}
      <StatusCard draft={draft} />
    </>
  );
}

function StatusCard({ draft }: { draft: BlueprintDraft }) {
  const discard = useDiscardBlueprintDraft();
  const retry = useRetryBlueprintDraft();
  const [confirm, setConfirm] = React.useState(false);
  const [splitOpen, setSplitOpen] = React.useState(false);
  return (
    <div className="mx-auto mt-6 max-w-2xl rounded-lg border border-slate-200 bg-white p-6 text-center text-sm">
      {draft.status === "PROCESSING" && (
        <>
          <Loader2 className="mx-auto size-8 animate-spin text-[#7C3AED]" aria-hidden />
          <p className="mt-3 font-medium text-slate-800" aria-live="polite">
            AI đang đọc đề và lập bảng kê từng câu…
          </p>
          <p className="mt-1 text-slate-500">
            Đề HSA đầy đủ thường mất 1–3 phút. Trang tự cập nhật, bạn có thể rời đi và quay lại sau.
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => setConfirm(true)}>
            Hủy phân tích
          </Button>
        </>
      )}
      {draft.status === "FAILED" && (
        <>
          <AlertTriangle className="mx-auto size-8 text-red-500" aria-hidden />
          <p className="mt-3 font-medium text-slate-800">Phân tích đề không thành công</p>
          {draft.jobError && <p className="mt-1 text-red-700">{draft.jobError}</p>}
          <div className="mt-4 flex justify-center gap-2">
            <Button
              size="sm"
              disabled={retry.isPending}
              onClick={() =>
                retry.mutate(draft.id, {
                  onError: (e) => toast.error(errorMessage(e, "Không chạy lại được")),
                })
              }
            >
              <RefreshCw /> Phân tích lại
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setConfirm(true)}>
              Bỏ bản nháp
            </Button>
          </div>
        </>
      )}
      {draft.status === "APPLIED" && (
        <>
          <p className="text-slate-700">
            Bản nháp đã được lưu thành ma trận <b className="font-mono">{draft.appliedBlueprintCode}</b>.{" "}
            <Link href="/admin/ma-tran-de" className="text-primary hover:underline">
              Xem danh sách ma trận
            </Link>
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
            Ma trận chỉ là cấu trúc đề; câu hỏi khi thi được bốc từ ngân hàng. Muốn dùng {draft.items.length}{" "}
            câu của đề “{draft.documentTitle}”, hãy tách chúng vào ngân hàng rồi duyệt.
          </p>
          <Button size="sm" className="mt-4" onClick={() => setSplitOpen(true)}>
            <Library /> Tách câu vào ngân hàng
          </Button>
          <SplitToBankDialog
            open={splitOpen}
            onOpenChange={setSplitOpen}
            draftId={draft.id}
            items={draft.items}
          />
          <FixedExamPanel draftId={draft.id} />
        </>
      )}
      {draft.status === "DISCARDED" && <p className="text-slate-700">Bản nháp đã bỏ.</p>}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Bỏ bản nháp này?"
        description={
          draft.status === "PROCESSING"
            ? "AI sẽ dừng ở bước kế tiếp; chi phí đã dùng không hoàn lại."
            : undefined
        }
        confirmLabel="Bỏ bản nháp"
        destructive
        pending={discard.isPending}
        onConfirm={() =>
          discard.mutate(draft.id, {
            onSuccess: () => setConfirm(false),
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </div>
  );
}

function ReadyView({ draft, header }: { draft: BlueprintDraft; header: React.ReactNode }) {
  const router = useRouter();
  const update = useUpdateBlueprintDraft(draft.id);
  const discard = useDiscardBlueprintDraft();
  const [items, setItems] = React.useState<InventoryItem[]>(draft.items);
  const [options, setOptions] = React.useState<BlueprintOptions>(draft.options);
  const [onlyFlagged, setOnlyFlagged] = React.useState(false);
  const [splitOpen, setSplitOpen] = React.useState(false);
  const [confirmDiscard, setConfirmDiscard] = React.useState(false);
  const dirty = JSON.stringify(items) !== JSON.stringify(draft.items);
  useUnsavedGuard(dirty && !update.isPending);

  const flags = flaggedRows(draft.warnings);
  const warnings = sortWarnings(draft.warnings);
  const groups = groupByPart(items);
  const lowCount = items.filter((i) => i.confidence < LOW_CONFIDENCE).length;

  const save = (nextOptions = options) =>
    update.mutate(
      { items, options: nextOptions, header: draft.header },
      {
        onSuccess: () => toast.success("Đã tính lại ma trận"),
        onError: (e) => toast.error(errorMessage(e, "Không tính lại được")),
      },
    );

  const setItem = (key: string, patch: Partial<InventoryItem>) =>
    setItems((xs) => xs.map((x) => (rowKey(x) === key ? { ...x, ...patch } : x)));

  const setOption = (patch: Partial<BlueprintOptions>) => {
    const next = { ...options, ...patch };
    setOptions(next);
    save(next);
  };

  return (
    <>
      {header}
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5">
        <section aria-labelledby="inv-title" className="rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
            <h2 id="inv-title" className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase">
              Bảng kê từng câu ({items.length})
            </h2>
            {draft.header?.examTitle && (
              <span className="truncate text-[13px] text-slate-500">· {draft.header.examTitle}</span>
            )}
            <label className="ml-auto flex items-center gap-2 text-[13px] text-slate-700">
              <Switch
                size="sm"
                checked={onlyFlagged}
                onCheckedChange={setOnlyFlagged}
                label="Chỉ câu cần xem lại"
              />
              Chỉ câu cần xem lại ({lowCount} tin cậy thấp)
            </label>
            <Button size="sm" className="h-8" disabled={!dirty || update.isPending} onClick={() => save()}>
              {update.isPending ? "Đang tính…" : "Lưu & tính lại"}
            </Button>
          </div>
          {groups.map((g) => {
            const hp = draft.header?.parts.find((p) => p.partNo === g.partNo);
            const rows = onlyFlagged
              ? g.rows.filter((r) => r.confidence < LOW_CONFIDENCE || rowFlag(flags, r))
              : g.rows;
            return (
              <div key={g.partNo}>
                <h3 className="bg-slate-50 px-4 py-2 text-[13px] font-semibold text-slate-700">
                  Phần {g.partNo}
                  {hp?.title ? ` · ${hp.title}` : ""}
                  <span className="font-normal text-slate-500">
                    {" "}
                    · {g.rows.length} câu{hp?.durationMinutes ? ` · ${hp.durationMinutes} phút` : ""}
                  </span>
                </h3>
                {rows.length > 0 && (
                  <table className="w-full text-[13px]">
                    <thead className="sr-only">
                      <tr>
                        <th>Số câu</th>
                        <th>Môn</th>
                        <th>Loại câu</th>
                        <th>Chùm</th>
                        <th>Mức độ</th>
                        <th>Tin cậy</th>
                        <th>Trang</th>
                        <th>Đoạn đầu câu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => {
                        const key = rowKey(r);
                        const flag = rowFlag(flags, r);
                        const low = r.confidence < LOW_CONFIDENCE;
                        return (
                          <tr
                            key={key}
                            className={cn(
                              "border-t border-slate-100",
                              flag === "ERROR" && "bg-red-50",
                              flag === "WARNING" && "bg-amber-50/60",
                              r.questionType === "OTHER" && "text-slate-400",
                            )}
                          >
                            <td className="w-12 px-3 py-1.5 font-semibold tabular-nums">{r.number}</td>
                            <td className="w-32 py-1">
                              <SmallSelect
                                aria-label={`Môn câu ${r.number}`}
                                value={r.subjectCode}
                                onChange={(e) =>
                                  setItem(key, { subjectCode: e.target.value as ExamSubjectCode })
                                }
                              >
                                {EXAM_SUBJECTS.map((s) => (
                                  <option key={s.code} value={s.code}>
                                    {s.label}
                                  </option>
                                ))}
                              </SmallSelect>
                            </td>
                            <td className="w-32 py-1 pl-1">
                              <SmallSelect
                                aria-label={`Loại câu ${r.number}`}
                                value={r.questionType}
                                onChange={(e) =>
                                  setItem(key, { questionType: e.target.value as InventoryType })
                                }
                              >
                                {TYPES.map((t) => (
                                  <option key={t} value={t}>
                                    {TYPE_LABEL[t]}
                                  </option>
                                ))}
                              </SmallSelect>
                            </td>
                            <td className="w-20 py-1 pl-1">
                              <TextInput
                                aria-label={`Chùm câu ${r.number}`}
                                className="h-9 px-2 font-mono text-xs"
                                maxLength={40}
                                placeholder="—"
                                value={r.clusterKey}
                                onChange={(e) => setItem(key, { clusterKey: e.target.value })}
                              />
                            </td>
                            <td className="w-32 py-1 pl-1">
                              <SmallSelect
                                aria-label={`Mức độ câu ${r.number}`}
                                value={r.difficulty ?? ""}
                                onChange={(e) =>
                                  setItem(key, { difficulty: (e.target.value || null) as Difficulty | null })
                                }
                              >
                                <option value="">—</option>
                                {DIFFICULTIES.map((d) => (
                                  <option key={d} value={d}>
                                    {DIFFICULTY_META[d].label}
                                  </option>
                                ))}
                              </SmallSelect>
                            </td>
                            <td
                              className={cn(
                                "w-16 px-2 text-right tabular-nums",
                                low ? "font-semibold text-amber-700" : "text-slate-500",
                              )}
                              title="Độ tin cậy của AI"
                            >
                              {Math.round(r.confidence * 100)}%
                            </td>
                            <td className="w-12 px-2 text-right text-slate-500 tabular-nums">
                              {r.page || "—"}
                            </td>
                            <td className="max-w-0 truncate px-3 text-slate-600" title={r.evidence}>
                              {r.evidence}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </section>

        <aside className="sticky top-4 space-y-4">
          <section
            aria-labelledby="proposal-title"
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="flex items-baseline justify-between">
              <h2
                id="proposal-title"
                className="text-[13px] font-semibold tracking-wide text-slate-600 uppercase"
              >
                Ma trận đề xuất
              </h2>
              <span className="text-[13px] text-slate-600 tabular-nums">
                {proposalTotal(draft.proposal)} câu
              </span>
            </div>
            {draft.proposal && (
              <>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {draft.proposal.code} · nghỉ {draft.proposal.breakSeconds} giây · Không dùng
                </p>
                <div className="mt-3 space-y-3">
                  {draft.proposal.parts.map((p) => (
                    <div key={p.partNo}>
                      <p className="flex justify-between text-[13px] font-semibold text-slate-800">
                        <span className="truncate">
                          Phần {p.partNo} · {p.title}
                        </span>
                        <span className="shrink-0 font-normal text-slate-600 tabular-nums">
                          {partTotal(p)} câu · {p.durationMinutes}′
                        </span>
                      </p>
                      <ul className="mt-1 space-y-0.5 text-[12.5px] text-slate-700">
                        {p.quotas.map((qt, i) => (
                          <li key={i} className="flex justify-between gap-2 rounded bg-slate-50 px-2 py-1">
                            <span className="truncate">
                              {SUBJECT_LABEL[qt.subjectCode]} ·{" "}
                              {qt.kind === "CLUSTER"
                                ? `${qt.quantity} chùm × ${qt.clusterSize} câu`
                                : `${qt.questionType ? TYPE_LABEL[qt.questionType] : "Mọi loại"}${
                                    qt.difficulty ? ` · ${DIFFICULTY_META[qt.difficulty].label}` : ""
                                  }`}
                            </span>
                            <span className="shrink-0 tabular-nums">{quotaCount(qt)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-[13px] text-slate-700">
              <label className="flex items-center justify-between gap-2">
                Bỏ mức độ (chỉ theo môn × loại câu)
                <Switch
                  checked={options.ignoreDifficulty}
                  disabled={update.isPending}
                  onCheckedChange={(v) => setOption({ ignoreDifficulty: v })}
                  label="Bỏ mức độ"
                />
              </label>
              <label className="flex items-center justify-between gap-2">
                Gộp chùm cùng môn, cùng cỡ
                <Switch
                  checked={options.mergeClusters}
                  disabled={update.isPending}
                  onCheckedChange={(v) => setOption({ mergeClusters: v })}
                  label="Gộp chùm cùng cỡ"
                />
              </label>
            </div>
            <div className="mt-4 space-y-2">
              <Button
                className="w-full bg-[#7C3AED] hover:bg-[#6D28D9]"
                disabled={!draft.canApply || dirty || update.isPending}
                onClick={() => router.push(`/admin/ma-tran-de/moi?draft=${draft.id}`)}
              >
                Mở trong trình soạn ma trận
              </Button>
              {dirty && (
                <p className="text-xs text-amber-700">Bảng kê đã sửa — bấm “Lưu & tính lại” trước.</p>
              )}
              {!draft.canApply && !dirty && (
                <p className="text-xs text-red-700">
                  Còn lỗi đỏ bên dưới, hãy sửa bảng kê trước khi lưu ma trận.
                </p>
              )}
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => setSplitOpen(true)}>
                  <Library /> Tách câu vào ngân hàng
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Bỏ bản nháp"
                  onClick={() => setConfirmDiscard(true)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          </section>

          {warnings.length > 0 && (
            <section aria-labelledby="warn-title" className="rounded-lg border border-slate-200 bg-white p-4">
              <h2
                id="warn-title"
                className="mb-2 text-[13px] font-semibold tracking-wide text-slate-600 uppercase"
              >
                Kiểm tra ({warnings.length})
              </h2>
              <ul className="space-y-1.5">
                {warnings.map((w, i) => (
                  <li
                    key={i}
                    className={cn(
                      "rounded border px-2.5 py-1.5 text-[12.5px]",
                      LEVEL_META[w.level].className,
                    )}
                  >
                    <b>{LEVEL_META[w.level].label}:</b> {w.message}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <SplitToBankDialog
        open={splitOpen}
        onOpenChange={setSplitOpen}
        draftId={draft.id}
        items={draft.items}
      />
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Bỏ bản nháp này?"
        description="Bảng kê và ma trận đề xuất sẽ không dùng được nữa. Ma trận đã lưu trước đó không bị ảnh hưởng."
        confirmLabel="Bỏ bản nháp"
        destructive
        pending={discard.isPending}
        onConfirm={() =>
          discard.mutate(draft.id, {
            onSuccess: () => {
              setConfirmDiscard(false);
              router.push("/admin/ma-tran-de");
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  );
}
