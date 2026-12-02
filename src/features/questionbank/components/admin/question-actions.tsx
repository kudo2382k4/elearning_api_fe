"use client";

import * as React from "react";
import { ConfirmDialog } from "@/components/admin/admin-ui";
import { useLifecycle, type LifecycleAction } from "../../api";
import type { QuestionStatus } from "../../types";

export type ActionKind = LifecycleAction["kind"] | "view" | "edit";

/** Hanh dong hop le theo trang thai (khop requireStatus o backend). */
export function actionsFor(status: QuestionStatus): ActionKind[] {
  switch (status) {
    case "DRAFT":
    case "REJECTED":
      return ["view", "edit", "submit", "delete"];
    case "IN_REVIEW":
      return ["view", "approve", "reject", "withdraw"];
    case "APPROVED":
      return ["view", "edit", "retire"];
    case "RETIRED":
      return ["view"];
  }
}

export const ACTION_LABEL: Record<ActionKind, string> = {
  view: "Xem",
  edit: "Sửa",
  submit: "Gửi duyệt",
  withdraw: "Rút về nháp",
  approve: "Duyệt",
  reject: "Từ chối",
  retire: "Ngừng lưu hành",
  delete: "Xóa",
};

type Pending = { id: number; kind: "reject" | "retire" | "delete" } | null;

/**
 * Chay hanh dong vong doi; cac hanh dong can xac nhan (tu choi co ly do bat buoc, ngung luu hanh, xoa)
 * mo dialog. Tra ve ham `run` + phan tu dialog de dat trong cay.
 */
export function useQuestionActions(
  opts: { onDone?: (id: number, kind: LifecycleAction["kind"]) => void } = {},
) {
  const lifecycle = useLifecycle();
  const [pending, setPending] = React.useState<Pending>(null);
  const { onDone } = opts;

  const exec = React.useCallback(
    (id: number, action: LifecycleAction) =>
      lifecycle.mutate(
        { id, action },
        {
          onSuccess: () => {
            setPending(null);
            onDone?.(id, action.kind);
          },
        },
      ),
    [lifecycle, onDone],
  );

  const run = React.useCallback(
    (id: number, kind: LifecycleAction["kind"]) => {
      if (kind === "reject" || kind === "retire" || kind === "delete") setPending({ id, kind });
      else exec(id, { kind } as LifecycleAction);
    },
    [exec],
  );

  const dialogs = (
    <>
      <ConfirmDialog
        open={pending?.kind === "reject"}
        onOpenChange={(v) => !v && setPending(null)}
        title={`Từ chối câu #${pending?.id ?? ""}`}
        description="Người soạn sẽ thấy lý do này khi sửa câu. Sửa xong câu quay về Nháp."
        confirmLabel="Từ chối"
        destructive
        pending={lifecycle.isPending}
        note={{
          label: "Lý do từ chối",
          required: true,
          maxLength: 1000,
          placeholder: "Vd: đáp án B sai, phương án C trùng ý…",
        }}
        onConfirm={(note) => pending && exec(pending.id, { kind: "reject", note })}
      />
      <ConfirmDialog
        open={pending?.kind === "retire"}
        onOpenChange={(v) => !v && setPending(null)}
        title={`Ngừng lưu hành câu #${pending?.id ?? ""}?`}
        description="Câu sẽ không được đưa vào đề mới; bài thi cũ không bị ảnh hưởng. Thao tác này không hoàn tác được."
        confirmLabel="Ngừng lưu hành"
        destructive
        pending={lifecycle.isPending}
        onConfirm={() => pending && exec(pending.id, { kind: "retire" })}
      />
      <ConfirmDialog
        open={pending?.kind === "delete"}
        onOpenChange={(v) => !v && setPending(null)}
        title={`Xóa câu #${pending?.id ?? ""}?`}
        description="Câu hỏi và mọi phiên bản sẽ bị xóa vĩnh viễn. Chỉ xóa được câu chưa từng được duyệt."
        confirmLabel="Xóa vĩnh viễn"
        destructive
        pending={lifecycle.isPending}
        onConfirm={() => pending && exec(pending.id, { kind: "delete" })}
      />
    </>
  );

  return { run, dialogs, isPending: lifecycle.isPending, variables: lifecycle.variables };
}
