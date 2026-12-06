"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, GitCompare, Info } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { diffWords } from "@/lib/utils/diff";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import { useQuestion, useVersion, useVersions } from "../../api";
import { useTopicIndex } from "../../hooks/use-topic-index";
import type { QuestionContent, QuestionDetail } from "../../types";
import { ChangeBadge, DifficultyChip, SourceBadge, StatusBadge, TypeTag } from "./badges";
import { useQuestionActions } from "./question-actions";
import { QuestionContentView, type ContentLike } from "./question-content-view";

export function QuestionDetailScreen() {
  const id = Number(useParams<{ questionId: string }>().questionId) || null;
  const q = useQuestion(id);
  const index = useTopicIndex();
  const [tab, setTab] = React.useState<"content" | "history">("content");

  if (q.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-[65fr_35fr] gap-5">
          <Skeleton className="h-[480px]" />
          <Skeleton className="h-[480px]" />
        </div>
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <div
        role="alert"
        className="mx-auto mt-10 max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center text-sm"
      >
        {isApiError(q.error) ? q.error.message : "Không tải được câu hỏi."}
        <Link href="/admin/cau-hoi" className="text-primary mt-3 block hover:underline">
          Về ngân hàng câu hỏi
        </Link>
      </div>
    );
  }

  const d = q.data;
  const subject = index.subjectById.get(d.subjectId);
  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "Ngân hàng câu hỏi", href: "/admin/cau-hoi" }, { label: `Câu #${d.id}` }]}
        title={
          <>
            Câu #{d.id} <StatusBadge status={d.status} />
          </>
        }
        meta={
          <>
            <TypeTag type={d.questionType} withLabel />
            <span className="text-slate-300">·</span>
            <span className="text-slate-700">{subject?.name ?? `Môn #${d.subjectId}`}</span>
            <DifficultyChip difficulty={d.difficulty} />
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">Lớp {d.grade}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
              Phiên bản v{d.currentVersion}
            </span>
            <SourceBadge source={d.source} />
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,65fr)_minmax(0,35fr)] items-start gap-5">
        <section className="rounded-lg border border-slate-200 bg-white">
          <div
            role="tablist"
            aria-label="Nội dung câu hỏi"
            className="flex gap-1 border-b border-slate-200 px-3"
          >
            {(
              [
                ["content", `Nội dung hiện hành (v${d.currentVersion})`],
                ["history", "Lịch sử phiên bản"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                type="button"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={cn(
                  "-mb-px border-b-2 px-3 py-2.5 text-[13px] font-medium",
                  tab === k
                    ? "border-primary text-primary"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="p-5">
            {tab === "content" ? (
              <QuestionContentView
                type={d.questionType}
                content={d.content}
                passageId={d.passageId}
                clusterOrder={d.clusterOrder}
              />
            ) : (
              <VersionHistory question={d} />
            )}
          </div>
        </section>

        <div className="space-y-4">
          <ActionPanel question={d} />
          <ReviewInfo question={d} />
          <Panel title="Phân loại">
            <dl className="space-y-2 text-[13px]">
              <Row label="Chuyên đề chính">
                {index.byId.get(d.primaryTopicId)?.path.join(" › ") ?? `#${d.primaryTopicId}`}
              </Row>
              <Row label="Chuyên đề phụ">
                {d.secondaryTopicIds.length ? (
                  <span className="flex flex-wrap gap-1">
                    {d.secondaryTopicIds.map((t) => (
                      <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                        {index.byId.get(t)?.name ?? `#${t}`}
                      </span>
                    ))}
                  </span>
                ) : (
                  "—"
                )}
              </Row>
              <Row label="Ngữ liệu">
                {d.passageId ? (
                  <Link href={`/admin/ngu-lieu/${d.passageId}`} className="text-primary hover:underline">
                    Chùm #{d.passageId}
                    {d.clusterOrder ? ` · câu ${d.clusterOrder}` : ""}
                  </Link>
                ) : (
                  "Câu đơn"
                )}
              </Row>
              <Row label="Người soạn">{d.createdBy ? `Người dùng #${d.createdBy}` : "—"}</Row>
              <Row label="Tạo lúc">{formatDateTime(d.createdAt)}</Row>
              <Row label="Cập nhật">{formatDateTime(d.updatedAt)}</Row>
            </dl>
          </Panel>
          <StatsPanel question={d} />
          <IrtPanel question={d} />
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 text-slate-900">{children}</dd>
    </div>
  );
}

function ActionPanel({ question: d }: { question: QuestionDetail }) {
  const router = useRouter();
  const me = useProfile();
  const actions = useQuestionActions({
    onDone: (_id, kind) => kind === "delete" && router.push("/admin/cau-hoi"),
  });
  const selfAuthored = !!me.data && d.createdBy === me.data.id;
  const busy = actions.isPending;
  return (
    <Panel title="Thao tác">
      <div className="flex flex-col gap-2">
        {(d.status === "DRAFT" || d.status === "REJECTED") && (
          <>
            <Button size="sm" className="h-9" disabled={busy} onClick={() => actions.run(d.id, "submit")}>
              Gửi duyệt
            </Button>
            <Button asChild variant="secondary" size="sm" className="h-9">
              <Link href={`/admin/cau-hoi/${d.id}/sua`}>Sửa</Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-red-600 hover:bg-red-50"
              disabled={busy}
              onClick={() => actions.run(d.id, "delete")}
            >
              Xóa
            </Button>
          </>
        )}
        {d.status === "IN_REVIEW" && (
          <>
            <Button
              size="sm"
              className="h-9 bg-[#16A34A] hover:bg-[#15803D]"
              disabled={busy}
              onClick={() => actions.run(d.id, "approve")}
            >
              Duyệt
            </Button>
            {selfAuthored && (
              <p className="-mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                <Info className="size-3.5 shrink-0" aria-hidden /> Câu do bạn soạn — nếu hệ thống bật duyệt
                độc lập, máy chủ sẽ không cho tự duyệt.
              </p>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="h-9 border-red-300 text-red-700 hover:bg-red-50"
              disabled={busy}
              onClick={() => actions.run(d.id, "reject")}
            >
              Từ chối
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              disabled={busy}
              onClick={() => actions.run(d.id, "withdraw")}
            >
              Rút về nháp
            </Button>
          </>
        )}
        {d.status === "APPROVED" && (
          <>
            <Button asChild size="sm" className="h-9">
              <Link href={`/admin/cau-hoi/${d.id}/sua`}>Sửa (tạo phiên bản mới)</Link>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-9 border-red-300 text-red-700 hover:bg-red-50"
              disabled={busy}
              onClick={() => actions.run(d.id, "retire")}
            >
              Ngừng lưu hành
            </Button>
          </>
        )}
        {d.status === "RETIRED" && (
          <p className="text-[13px] text-slate-600">
            Câu đã ngừng lưu hành — chỉ xem. Bài thi cũ vẫn giữ nguyên phiên bản đã phát.
          </p>
        )}
      </div>
      {actions.dialogs}
    </Panel>
  );
}

function ReviewInfo({ question: d }: { question: QuestionDetail }) {
  return (
    <Panel title="Thông tin duyệt">
      {d.reviewedAt ? (
        <dl className="space-y-2 text-[13px]">
          <Row label="Người duyệt">{d.reviewedBy ? `Người dùng #${d.reviewedBy}` : "—"}</Row>
          <Row label="Thời gian">{formatDateTime(d.reviewedAt)}</Row>
          <Row label={d.status === "REJECTED" ? "Lý do từ chối" : "Ghi chú"}>
            <span className={cn(d.status === "REJECTED" && "text-red-700")}>{d.reviewNote || "—"}</span>
          </Row>
        </dl>
      ) : (
        <p className="text-[13px] text-slate-500">Chưa được duyệt.</p>
      )}
    </Panel>
  );
}

function StatsPanel({ question: d }: { question: QuestionDetail }) {
  const s = d.stats;
  const attempts = s?.attemptCount ?? 0;
  const rate = attempts > 0 ? (s!.correctCount ?? 0) / attempts : null;
  const warn = rate != null && attempts >= 30 && (rate < 0.2 || rate > 0.95);
  return (
    <Panel title="Thống kê làm bài">
      {attempts === 0 ? (
        <p className="text-[13px] text-slate-500">Chưa có lượt làm.</p>
      ) : (
        <div className="space-y-3 text-[13px]">
          <dl className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Lượt làm" value={formatNumber(attempts)} />
            <Stat
              label="TG trung bình"
              value={s?.avgTimeMs != null ? `${Math.round(s.avgTimeMs / 1000)} giây` : "—"}
            />
            <Stat label="Báo lỗi" value={formatNumber(s?.flagCount ?? 0)} danger={(s?.flagCount ?? 0) > 0} />
          </dl>
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-600">
              <span>Tỉ lệ đúng</span>
              <span className="font-semibold tabular-nums">{Math.round(rate! * 100)}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={Math.round(rate! * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tỉ lệ đúng"
            >
              <div
                className={cn("h-full rounded-full", warn ? "bg-orange-500" : "bg-[#16A34A]")}
                style={{ width: `${rate! * 100}%` }}
              />
            </div>
          </div>
          {warn && (
            <p className="flex items-start gap-1.5 rounded-md bg-orange-50 px-2.5 py-2 text-xs text-orange-800">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Câu có thể quá {rate! < 0.2 ? "khó" : "dễ"} so với mức độ đã gán.
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-md bg-slate-50 px-2 py-2">
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className={cn("mt-0.5 font-semibold tabular-nums", danger && "text-red-600")}>{value}</dd>
    </div>
  );
}

const IRT_LABEL: Record<string, string> = {
  NONE: "Chưa hiệu chỉnh",
  PL1: "1PL (Rasch)",
  PL2: "2PL",
  PL3: "3PL",
};
const fmtParam = (v: number | string | null | undefined) =>
  v == null
    ? "—"
    : Number(v)
        .toFixed(3)
        .replace(/\.?0+$/, "");

function IrtPanel({ question: d }: { question: QuestionDetail }) {
  const irt = d.irt;
  const model = irt?.model ?? "NONE";
  return (
    <Panel title="Tham số IRT">
      {model === "NONE" ? (
        <p className="text-[13px] text-slate-500">Chưa hiệu chỉnh. Cần thêm dữ liệu làm bài để hiệu chỉnh.</p>
      ) : (
        <dl className="space-y-2 text-[13px]">
          <Row label="Mô hình">{IRT_LABEL[model] ?? model}</Row>
          <Row label="a (phân biệt)">{fmtParam(irt?.a)}</Row>
          <Row label="b (độ khó)">{fmtParam(irt?.b)}</Row>
          <Row label="c (đoán mò)">{fmtParam(irt?.c)}</Row>
          <Row label="Cỡ mẫu">{irt?.sampleSize != null ? formatNumber(irt.sampleSize) : "—"}</Row>
          <Row label="Hiệu chỉnh">{irt?.calibratedAt ? formatDateTime(irt.calibratedAt) : "—"}</Row>
        </dl>
      )}
    </Panel>
  );
}

// ---- Lich su phien ban + so sanh ----

function VersionHistory({ question: d }: { question: QuestionDetail }) {
  const versions = useVersions(d.id);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [compare, setCompare] = React.useState(false);
  const version = useVersion(d.id, selected);

  if (versions.isPending) return <Skeleton className="h-40" />;
  if (versions.isError) return <p className="text-sm text-red-600">Không tải được lịch sử phiên bản.</p>;

  return (
    <div className="space-y-4">
      <ol className="divide-y divide-slate-100 rounded-md border border-slate-200">
        {(versions.data ?? []).map((v) => (
          <li key={v.versionNo}>
            <button
              type="button"
              onClick={() => (setSelected(v.versionNo === selected ? null : v.versionNo), setCompare(false))}
              aria-expanded={selected === v.versionNo}
              className={cn(
                "flex w-full items-start gap-3 px-3 py-2.5 text-left text-[13px] hover:bg-slate-50",
                selected === v.versionNo && "bg-blue-50/60",
              )}
            >
              <span className="w-10 shrink-0 font-mono font-semibold text-slate-800">v{v.versionNo}</span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <ChangeBadge change={v.changeType} />
                  {v.current && (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                      Hiện hành
                    </span>
                  )}
                  <span className="text-slate-500">
                    {v.changedBy ? `Người dùng #${v.changedBy}` : "Hệ thống"} · {formatDateTime(v.createdAt)}
                  </span>
                </span>
                {v.changeNote && <span className="block text-slate-700">{v.changeNote}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {selected != null && (
        <div className="rounded-md border border-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[13px] font-semibold">
              Phiên bản v{selected}
              {compare && ` so với hiện hành v${d.currentVersion}`}
            </p>
            {selected !== d.currentVersion && (
              <Button
                variant="secondary"
                size="sm"
                className="h-8"
                onClick={() => setCompare((c) => !c)}
                aria-pressed={compare}
              >
                <GitCompare /> {compare ? "Xem đầy đủ" : "So sánh với hiện hành"}
              </Button>
            )}
          </div>
          <div className="p-4">
            {version.isPending ? (
              <Skeleton className="h-32" />
            ) : version.data ? (
              compare ? (
                <VersionDiff oldV={version.data} newV={d.content} />
              ) : (
                <QuestionContentView type={d.questionType} content={version.data} />
              )
            ) : (
              <p className="text-sm text-red-600">Không tải được phiên bản.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const optionsText = (c: ContentLike) =>
  (c.options ?? [])
    .map((o) => `${o.label}. ${o.content}${o.label === c.correctOption ? "  ✓" : ""}`)
    .join("\n");

/** Diff 2 cot theo tung truong: chu them xanh, chu bot do gach. */
function VersionDiff({ oldV, newV }: { oldV: QuestionContent; newV: QuestionContent }) {
  const fields: [string, string, string][] = [
    ["Đề bài", oldV.stem, newV.stem],
    ...(oldV.options || newV.options
      ? ([["Phương án (✓ = đáp án đúng)", optionsText(oldV), optionsText(newV)]] as [
          string,
          string,
          string,
        ][])
      : []),
    ...(oldV.answerValue || newV.answerValue
      ? ([["Đáp án điền", oldV.answerValue ?? "", newV.answerValue ?? ""]] as [string, string, string][])
      : []),
    ["Lời giải", oldV.solution ?? "", newV.solution ?? ""],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-xs font-semibold text-slate-500">
        <span>v{oldV.versionNo} (cũ)</span>
        <span>v{newV.versionNo} (hiện hành)</span>
      </div>
      {fields.map(([label, a, b]) => {
        const parts = diffWords(a, b);
        const same = a === b;
        return (
          <div key={label}>
            <p className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-600">
              {label}
              {same && <span className="font-normal text-slate-400">(không đổi)</span>}
            </p>
            <div className="grid grid-cols-2 gap-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap">
              <div className="rounded border border-slate-200 bg-white p-2">
                {parts.map((p, i) =>
                  p.type === "add" ? null : (
                    <span key={i} className={cn(p.type === "del" && "bg-red-100 text-red-700 line-through")}>
                      {p.text}
                    </span>
                  ),
                )}
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                {parts.map((p, i) =>
                  p.type === "del" ? null : (
                    <span key={i} className={cn(p.type === "add" && "bg-green-100 text-green-800")}>
                      {p.text}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
