"use client";

import * as React from "react";
import Link from "next/link";
import { Library } from "lucide-react";
import { toast } from "sonner";
import { SmallSelect } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSubjectLookup } from "@/features/content/api/admin";
import type { ExamSubjectCode } from "@/features/exam/types/admin";
import { TopicPicker } from "@/features/questionbank/components/admin/topic-picker";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import { errorMessage, useSplitToBank } from "../api";
import { subjectsOf } from "../lib";
import type { InventoryItem, SplitToBankResponse } from "../types";

const PER_JOB = 30;

interface Row {
  on: boolean;
  topicIds: number[];
  grade: number;
}

/**
 * Tach cau trong de vao ngan hang: moi mon trong bang ke chon chuyen de dich + lop. He thong chia thanh cac job
 * Tach de (toi da 30 cau / job, theo khoang trang); cau vao ngan hang o trang thai Nhap, duyet o trang yeu cau AI.
 */
export function SplitToBankDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  draftId: number;
  items: InventoryItem[];
}) {
  // Noi dung chi mount khi mo -> moi lan mo la form moi
  return props.open ? <SplitForm {...props} /> : null;
}

function SplitForm({
  open,
  onOpenChange,
  draftId,
  items,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  draftId: number;
  items: InventoryItem[];
}) {
  const subjects = subjectsOf(items);
  const { subjects: contentSubjects } = useSubjectLookup();
  const index = useTopicIndex();
  const split = useSplitToBank(draftId);
  const [rows, setRows] = React.useState<Record<string, Row>>(() =>
    Object.fromEntries(subjects.map((s) => [s.code, { on: true, topicIds: [], grade: 12 }])),
  );
  const [done, setDone] = React.useState<SplitToBankResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const chosen = subjects.filter((s) => rows[s.code]?.on);
  const missingTopics = chosen.filter((s) => !rows[s.code]?.topicIds.length);
  const jobCount = chosen.reduce((n, s) => n + Math.ceil(s.count / PER_JOB), 0);
  const setRow = (code: ExamSubjectCode, patch: Partial<Row>) =>
    setRows((r) => ({ ...r, [code]: { ...r[code], ...patch } }));

  const submit = () => {
    setError(null);
    split.mutate(
      chosen.map((s) => ({
        subjectCode: s.code,
        topicIds: rows[s.code].topicIds,
        grade: rows[s.code].grade,
      })),
      {
        onSuccess: (r) => {
          setDone(r);
          toast.success(`Đã tạo ${r.jobs.length} yêu cầu tách câu`);
        },
        onError: (e) => setError(errorMessage(e, "Không tạo được yêu cầu tách câu")),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !split.isPending && onOpenChange(v)}>
      <DialogContent className="max-h-[92dvh] max-w-[720px] overflow-y-auto rounded-xl">
        <DialogTitle className="flex items-center gap-2 text-lg">
          <Library className="size-5" aria-hidden /> Tách câu vào ngân hàng
        </DialogTitle>
        <DialogDescription className="text-[13px] text-slate-600">
          AI tách từng câu của đề thành câu hỏi Nháp trong ngân hàng (dùng chức năng Tách đề). Mỗi môn cần
          chọn chuyên đề để gắn câu; câu tách xong vẫn phải qua bước duyệt câu AI.
        </DialogDescription>

        {done ? (
          <div className="space-y-3">
            <p className="text-[13px] text-slate-700">Đã xếp hàng {done.jobs.length} yêu cầu:</p>
            <ul className="divide-y rounded-lg border text-[13px]">
              {done.jobs.map((j) => (
                <li key={j.jobId} className="flex items-center justify-between px-3 py-2">
                  <span>
                    {subjects.find((s) => s.code === j.subjectCode)?.label ?? j.subjectCode} · trang{" "}
                    {j.pageFrom}–{j.pageTo} · {j.questionCount} câu
                  </span>
                  <Link
                    href={`/admin/ai/yeu-cau/${j.jobId}`}
                    className="text-primary font-medium hover:underline"
                  >
                    Xem yêu cầu #{j.jobId}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button onClick={() => onOpenChange(false)}>Đóng</Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {subjects.map((s) => {
              const row = rows[s.code];
              if (!row) return null;
              const subjectId = contentSubjects.find((c) => c.code === s.code)?.id ?? null;
              return (
                <fieldset key={s.code} className="rounded-lg border border-slate-200 p-3">
                  <legend className="sr-only">{s.label}</legend>
                  <div className="flex items-center gap-3">
                    <label className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={row.on}
                        onChange={(e) => setRow(s.code, { on: e.target.checked })}
                        className="size-4"
                      />
                      {s.label} <span className="font-normal text-slate-500">· {s.count} câu</span>
                    </label>
                    <SmallSelect
                      aria-label={`Lớp, môn ${s.label}`}
                      className="w-28"
                      value={row.grade}
                      disabled={!row.on}
                      onChange={(e) => setRow(s.code, { grade: Number(e.target.value) })}
                    >
                      {[10, 11, 12].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g}
                        </option>
                      ))}
                    </SmallSelect>
                  </div>
                  {row.on && (
                    <div className="mt-2">
                      <TopicPicker
                        index={index}
                        subjectId={subjectId}
                        multiple
                        max={10}
                        value={row.topicIds}
                        onChange={(ids) => setRow(s.code, { topicIds: ids })}
                        placeholder="Chọn chuyên đề (1–10) để gắn câu"
                        invalid={row.topicIds.length === 0}
                      />
                    </div>
                  )}
                </fieldset>
              );
            })}
            <p className="text-[13px] text-slate-600">
              Sẽ tạo <b>{jobCount}</b> yêu cầu Tách đề (tối đa {PER_JOB} câu mỗi yêu cầu); chi phí tính vào
              ngân sách AI tháng.
            </p>
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
                disabled={split.isPending}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={!chosen.length || missingTopics.length > 0 || split.isPending}>
                {split.isPending ? "Đang tạo…" : "Tách câu"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
