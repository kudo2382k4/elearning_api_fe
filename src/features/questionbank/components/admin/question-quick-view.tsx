"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { Drawer } from "@/components/admin/drawer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { useQuestion } from "../../api";
import type { TopicIndex } from "../../hooks/use-topic-index";
import { DifficultyChip, SourceBadge, StatusBadge, TypeTag } from "./badges";
import { useQuestionActions } from "./question-actions";
import { QuestionContentView } from "./question-content-view";

/**
 * Drawer xem nhanh (C5 rut gon): duyet / tu choi ngay trong drawer, J/K chuyen cau sau/truoc.
 * Duyet xong tu chuyen sang cau ke tiep de duyet lien tuc.
 */
export function QuestionQuickView({
  id,
  ids,
  index,
  onNavigate,
  onClose,
}: {
  id: number | null;
  ids: number[];
  index: TopicIndex;
  onNavigate: (id: number) => void;
  onClose: () => void;
}) {
  const q = useQuestion(id);
  const me = useProfile();
  const pos = id ? ids.indexOf(id) : -1;
  const prev = pos > 0 ? ids[pos - 1] : undefined;
  const next = pos >= 0 && pos < ids.length - 1 ? ids[pos + 1] : undefined;

  const actions = useQuestionActions({
    onDone: (_id, kind) => {
      if (kind === "approve" || kind === "reject" || kind === "delete") {
        if (next) onNavigate(next);
        else onClose();
      }
    },
  });

  const d = q.data;
  const selfAuthored = !!d && !!me.data && d.createdBy === me.data.id;
  const topic = d ? index.byId.get(d.primaryTopicId) : undefined;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable=true]")) return;
    if (e.key === "j" && next) {
      e.preventDefault();
      onNavigate(next);
    } else if (e.key === "k" && prev) {
      e.preventDefault();
      onNavigate(prev);
    }
  };

  return (
    <>
      <Drawer
        open={id != null}
        onOpenChange={(v) => !v && onClose()}
        onKeyDown={onKeyDown}
        title={
          <>
            Câu #{id}
            {d && <StatusBadge status={d.status} />}
          </>
        }
        description={
          ids.length > 0 && pos >= 0
            ? `${pos + 1}/${ids.length} trên trang · phím J / K để chuyển câu`
            : undefined
        }
        headerExtra={
          <>
            <Button
              variant="secondary"
              size="sm"
              className="size-8 px-0"
              disabled={!prev}
              onClick={() => prev && onNavigate(prev)}
              aria-label="Câu trước (K)"
              title="Câu trước (K)"
            >
              <ChevronUp />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="size-8 px-0"
              disabled={!next}
              onClick={() => next && onNavigate(next)}
              aria-label="Câu sau (J)"
              title="Câu sau (J)"
            >
              <ChevronDown />
            </Button>
          </>
        }
        footer={
          d && (
            <div className="flex flex-wrap items-center gap-2">
              {d.status === "IN_REVIEW" && (
                <>
                  <Button
                    size="sm"
                    className="h-9 bg-[#16A34A] hover:bg-[#15803D]"
                    disabled={selfAuthored || actions.isPending}
                    title={selfAuthored ? "Không được tự duyệt câu do chính mình soạn" : undefined}
                    onClick={() => actions.run(d.id, "approve")}
                  >
                    Duyệt
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 border-red-300 text-red-700 hover:bg-red-50"
                    disabled={actions.isPending}
                    onClick={() => actions.run(d.id, "reject")}
                  >
                    Từ chối
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9"
                    disabled={actions.isPending}
                    onClick={() => actions.run(d.id, "withdraw")}
                  >
                    Rút về nháp
                  </Button>
                  {selfAuthored && (
                    <span className="text-xs text-slate-500">Không được tự duyệt câu do chính mình soạn</span>
                  )}
                </>
              )}
              {(d.status === "DRAFT" || d.status === "REJECTED") && (
                <>
                  <Button
                    size="sm"
                    className="h-9"
                    disabled={actions.isPending}
                    onClick={() => actions.run(d.id, "submit")}
                  >
                    Gửi duyệt
                  </Button>
                  <Button asChild size="sm" variant="secondary" className="h-9">
                    <Link href={`/admin/cau-hoi/${d.id}/sua`}>Sửa</Link>
                  </Button>
                </>
              )}
              {d.status === "APPROVED" && (
                <Button asChild size="sm" variant="secondary" className="h-9">
                  <Link href={`/admin/cau-hoi/${d.id}/sua`}>Sửa (tạo phiên bản mới)</Link>
                </Button>
              )}
              <Button asChild size="sm" variant="ghost" className="ml-auto h-9">
                <Link href={`/admin/cau-hoi/${d.id}`}>
                  Mở trang chi tiết <ExternalLink />
                </Link>
              </Button>
            </div>
          )
        }
      >
        {q.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24" />
            <Skeleton className="h-40" />
          </div>
        ) : q.isError || !d ? (
          <p role="alert" className="text-sm text-red-600">
            {isApiError(q.error) ? q.error.message : "Không tải được câu hỏi."}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <TypeTag type={d.questionType} withLabel />
              <span className="text-slate-300">·</span>
              <span className="text-slate-700">{index.subjectById.get(d.subjectId)?.name}</span>
              <DifficultyChip difficulty={d.difficulty} />
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">Lớp {d.grade}</span>
              <span className="font-mono text-slate-500">v{d.currentVersion}</span>
              <SourceBadge source={d.source} />
            </div>
            <p className="text-[13px] text-slate-600">
              Chuyên đề:{" "}
              <span className="text-slate-900">{topic?.path.join(" › ") ?? `#${d.primaryTopicId}`}</span>
              {d.secondaryTopicIds.length > 0 && (
                <> · phụ: {d.secondaryTopicIds.map((t) => index.byId.get(t)?.name ?? `#${t}`).join(", ")}</>
              )}
            </p>
            {d.status === "REJECTED" && d.reviewNote && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">
                <span className="font-semibold">Lý do từ chối:</span> {d.reviewNote}
              </div>
            )}
            <QuestionContentView
              key={d.id}
              type={d.questionType}
              content={d.content}
              passageId={d.passageId}
              clusterOrder={d.clusterOrder}
            />
          </div>
        )}
      </Drawer>
      {actions.dialogs}
    </>
  );
}
