"use client";

import * as React from "react";
import {
  Ban,
  CircleAlert,
  CircleCheck,
  Clock3,
  FileImage,
  FileText,
  LoaderCircle,
  ScanLine,
  Sparkles,
  TextCursorInput,
} from "lucide-react";
import { Chip } from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { useProfile } from "@/features/account/api";
import { cn } from "@/lib/utils/cn";
import {
  CHECKS,
  ITEM_STATUS_META,
  JOB_STATUS_META,
  MODE_META,
  checkStates,
  formatUsd,
  isPdf,
  toNumber,
  type CheckState,
} from "../config";
import type { GenerationItem, GenerationMode, JobStatus } from "../types";

/** Nhan tim nho cho moi noi dung do AI viet. */
export function AiTag({ className }: { className?: string }) {
  return (
    <Chip className={cn("bg-[#F5F3FF] text-[#7C3AED]", className)}>
      <Sparkles className="size-3" aria-hidden /> AI sinh · cần người duyệt
    </Chip>
  );
}

export function ModeChip({ mode }: { mode: GenerationMode }) {
  return (
    <Chip
      className={cn(mode === "FROM_DOCUMENT" ? "bg-[#F5F3FF] text-[#7C3AED]" : "bg-blue-50 text-blue-700")}
    >
      {mode === "FROM_DOCUMENT" && <Sparkles className="size-3" aria-hidden />}
      {MODE_META[mode].short}
    </Chip>
  );
}

const JOB_ICON: Record<JobStatus, React.ComponentType<{ className?: string }>> = {
  QUEUED: Clock3,
  RUNNING: LoaderCircle,
  VALIDATING: LoaderCircle,
  DONE: CircleCheck,
  FAILED: CircleAlert,
  CANCELLED: Ban,
};

export function JobStatusBadge({
  status,
  cancelling,
  className,
}: {
  status: JobStatus;
  cancelling?: boolean;
  className?: string;
}) {
  const meta = JOB_STATUS_META[status];
  const Icon = JOB_ICON[status];
  return (
    <Chip className={cn("gap-1 px-2 py-1", meta.className, className)}>
      <Icon className={cn("size-3.5", meta.spinning && "animate-spin")} aria-hidden />
      {cancelling ? "Đang hủy…" : meta.label}
    </Chip>
  );
}

export function ItemStatusBadge({ item }: { item: Pick<GenerationItem, "status" | "questionId"> }) {
  const meta = ITEM_STATUS_META[item.status];
  const Icon = item.status === "ACCEPTED" ? CircleCheck : CircleAlert;
  return (
    <Chip className={cn("gap-1 px-2 py-1", meta.className)}>
      <Icon className="size-3.5" aria-hidden />
      {meta.label}
    </Chip>
  );
}

const DOT: Record<CheckState, { className: string; label: string }> = {
  pass: { className: "bg-[#16A34A]", label: "qua" },
  fail: { className: "bg-[#DC2626]", label: "bị loại ở lớp này" },
  warn: { className: "bg-[#EAB308]", label: "có cảnh báo" },
  skip: { className: "bg-slate-300", label: "chưa kiểm tra" },
};

/** 5 cham theo thu tu lop kiem tra; tooltip neu ten lop + ket qua. */
export function CheckPipeline({
  item,
  states,
  className,
}: {
  item?: Pick<GenerationItem, "status" | "warnings">;
  states?: CheckState[];
  className?: string;
}) {
  const s = states ?? (item ? checkStates(item) : CHECKS.map(() => "pass" as CheckState));
  const summary = CHECKS.map((c, i) => `${c.label}: ${DOT[s[i]!].label}`).join(" · ");
  return (
    <span
      role="img"
      aria-label={`Kết quả 5 lớp kiểm tra — ${summary}`}
      title={summary}
      className={cn("inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1.5", className)}
    >
      {s.map((st, i) => (
        <span key={CHECKS[i]!.key} className={cn("size-2 rounded-full", DOT[st].className)} />
      ))}
    </span>
  );
}

/** Chu thich 5 lop kiem tra (dung o form tao + chu giai). */
export function CheckLegend({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={cn("space-y-2", compact && "space-y-1")}>
      {CHECKS.map((c, i) => (
        <li key={c.key} className="flex items-start gap-2.5 text-[13px] leading-snug">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#F5F3FF] text-[11px] font-semibold text-[#7C3AED]">
            {i + 1}
          </span>
          <span>
            <span className="font-semibold text-slate-800">{c.label}:</span>{" "}
            <span className="text-slate-600">{c.description}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function SourceQuote({ quote, page }: { quote: string; page: number | null }) {
  return (
    <figure className="rounded-r-md border-l-[3px] border-[#7C3AED] bg-[#F5F3FF]/70 px-4 py-2.5">
      <figcaption className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wide text-[#7C3AED] uppercase">
        Trích nguồn tài liệu
        {page != null && <span className="font-medium normal-case">Trang {page}</span>}
      </figcaption>
      <blockquote className="text-[13px] leading-relaxed text-slate-700 italic">
        <Markdown inline>{`“${quote}”`}</Markdown>
      </blockquote>
    </figure>
  );
}

export function TextLayerChip({ hasTextLayer, mimeType }: { hasTextLayer: boolean; mimeType: string }) {
  if (hasTextLayer)
    return (
      <Chip className="bg-[#DCFCE7] text-[#15803D]">
        <TextCursorInput className="size-3" aria-hidden /> Có lớp chữ
      </Chip>
    );
  return (
    <Chip
      className="bg-[#FEF9C3] text-[#A16207]"
      title="Không đối chiếu được đoạn trích nguồn tự động; người duyệt cần kiểm tra kỹ hơn"
    >
      <ScanLine className="size-3" aria-hidden /> {isPdf(mimeType) ? "Bản scan" : "Ảnh"}
    </Chip>
  );
}

export function DocIcon({ mimeType, className }: { mimeType: string; className?: string }) {
  const pdf = isPdf(mimeType);
  const Icon = pdf ? FileText : FileImage;
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-md",
        pdf ? "bg-red-50 text-red-600" : "bg-sky-50 text-sky-600",
        className,
      )}
      aria-hidden
    >
      <Icon className="size-4.5" />
    </span>
  );
}

/** Thanh tien do 3 chang: Sinh cau -> Kiem tra -> Luu. */
export function JobProgress({
  status,
  done,
  total,
  compact = false,
}: {
  status: JobStatus;
  done: number;
  total: number;
  compact?: boolean;
}) {
  const stage = status === "QUEUED" ? -1 : status === "RUNNING" ? 0 : done > 0 ? 2 : 1;
  const pct =
    status === "QUEUED"
      ? 4
      : status === "RUNNING"
        ? 22
        : status === "VALIDATING"
          ? done > 0 && total > 0
            ? 66 + Math.round((done / total) * 34)
            : 50
          : 100;
  const label =
    status === "QUEUED"
      ? "Đang chờ tới lượt"
      : status === "RUNNING"
        ? "Đang sinh câu"
        : done > 0
          ? `Đang lưu ${done}/${total} câu`
          : `Đang kiểm tra ${total} câu`;
  if (compact)
    return (
      <div className="w-full min-w-24">
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              status === "RUNNING" ? "bg-[#7C3AED]" : "bg-[#2563EB]",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1 truncate text-[11px] text-slate-500">{label}</p>
      </div>
    );
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[13px]">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="text-slate-500 tabular-nums">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ol className="mt-2 grid grid-cols-3 text-[12px]">
        {["Sinh câu", "Kiểm tra", "Lưu"].map((s, i) => (
          <li
            key={s}
            className={cn(
              "flex items-center gap-1.5",
              i === 1 && "justify-center",
              i === 2 && "justify-end",
              i < stage ? "text-[#16A34A]" : i === stage ? "font-semibold text-slate-900" : "text-slate-400",
            )}
          >
            {i < stage ? (
              <CircleCheck className="size-3.5" aria-hidden />
            ) : i === stage ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <span className="size-3.5 rounded-full border border-current" aria-hidden />
            )}
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Thanh ngan sach thang 4 sac do: da dung / dang cho / lan nay / con lai. */
export function BudgetBar({
  spent,
  pending,
  current = 0,
  budget,
  showLegend = true,
}: {
  spent: number | string;
  pending: number | string;
  current?: number | string;
  budget: number | string;
  showLegend?: boolean;
}) {
  const b = Math.max(toNumber(budget), 0.0001);
  const s = toNumber(spent);
  const p = toNumber(pending);
  const c = toNumber(current);
  const over = s + p + c > b;
  const pct = (v: number) => `${Math.min(100, (v / b) * 100)}%`;
  const left = Math.max(0, b - s - p - c);
  return (
    <div>
      <div
        className={cn("flex h-2 overflow-hidden rounded-full", over ? "bg-red-100" : "bg-slate-200/70")}
        role="img"
        aria-label={`Ngân sách ${formatUsd(b)}: đã dùng ${formatUsd(s)}, đang chờ ${formatUsd(p)}, lần này ${formatUsd(c)}, còn lại ${formatUsd(left)}`}
      >
        <span className="h-full bg-slate-600" style={{ width: pct(s) }} />
        <span className="h-full bg-[#A5B4FC]" style={{ width: pct(p) }} />
        <span className={cn("h-full", over ? "bg-red-500" : "bg-[#7C3AED]")} style={{ width: pct(c) }} />
      </div>
      {showLegend && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px]">
          <LegendItem dot="bg-slate-600" label="Đã dùng" value={formatUsd(s)} />
          <LegendItem dot="bg-[#A5B4FC]" label="Đang chờ" value={formatUsd(p)} />
          <LegendItem
            dot={over ? "bg-red-500" : "bg-[#7C3AED]"}
            label="Lần này"
            value={formatUsd(c)}
            strong
          />
          <LegendItem dot="bg-slate-200" label="Còn lại" value={formatUsd(left)} />
        </dl>
      )}
    </div>
  );
}

function LegendItem({
  dot,
  label,
  value,
  strong,
}: {
  dot: string;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", dot)} aria-hidden />
      <dt className="text-slate-600">{label}:</dt>
      <dd className={cn("tabular-nums", strong ? "font-semibold text-[#7C3AED]" : "text-slate-700")}>
        {value}
      </dd>
    </div>
  );
}

/** Ten nguoi tao: chinh minh -> ten ho so; nguoi khac (chua co API nguoi dung) -> "Admin #7". */
export function useUserLabel() {
  const profile = useProfile();
  const me = profile.data;
  return React.useCallback(
    (id: number | null | undefined) => {
      if (id == null) return "—";
      if (me && me.id === id) return me.fullName ?? "Bạn";
      return `Admin #${id}`;
    },
    [me],
  );
}

export function initials(name: string) {
  const parts = name.replace(/#\d+/, "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return name.replace(/\D/g, "").slice(0, 2) || "?";
  return (
    parts.length === 1 ? parts[0]!.slice(0, 2) : parts[0]![0]! + parts[parts.length - 1]![0]!
  ).toUpperCase();
}
