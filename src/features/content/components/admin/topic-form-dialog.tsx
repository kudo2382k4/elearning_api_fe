"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FormRow, SmallSelect, Switch, TextInput } from "@/components/admin/admin-ui";
import { isApiError } from "@/lib/api/types";
import { ContentErrorCode, useSaveTopic } from "../../api/admin";
import type { Subject, TopicNode } from "../../types";

export type TopicDialogState =
  | { mode: "create"; subject: Subject; parent: TopicNode | null }
  | { mode: "edit"; subject: Subject; node: TopicNode }
  | null;

/** Tao / sua chuyen de: ten, lop, thu tu, trong so (0–1, 3 chu so thap phan), hien thi. */
export function TopicFormDialog({ state, onClose }: { state: TopicDialogState; onClose: () => void }) {
  const key = state
    ? state.mode === "edit"
      ? `e${state.node.id}`
      : `c${state.parent?.id ?? "root"}`
    : "none";
  return (
    <Dialog open={!!state} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[480px] rounded-xl p-5">
        {state && <TopicForm key={key} state={state} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function TopicForm({ state, onClose }: { state: NonNullable<TopicDialogState>; onClose: () => void }) {
  const save = useSaveTopic();
  const node = state.mode === "edit" ? state.node : null;
  const [name, setName] = React.useState(node?.name ?? "");
  const [grade, setGrade] = React.useState(node?.grade ? String(node.grade) : "");
  const [order, setOrder] = React.useState(node ? String(node.displayOrder) : "");
  const [weight, setWeight] = React.useState(node?.examWeight != null ? String(node.examWeight) : "");
  const [active, setActive] = React.useState(node?.isActive ?? true);
  const [errors, setErrors] = React.useState<{
    name?: string;
    weight?: string;
    order?: string;
    form?: string;
  }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Tên chuyên đề không được để trống";
    else if (name.length > 255) errs.name = "Tên chuyên đề không được vượt quá 255 ký tự";
    const w = weight.trim().replace(",", ".");
    if (w && !/^(0(\.\d{1,3})?|1(\.0{1,3})?)$/.test(w))
      errs.weight = "Trọng số trong khoảng 0 đến 1, tối đa 3 chữ số thập phân";
    if (order && !/^\d+$/.test(order)) errs.order = "Thứ tự hiển thị không được âm";
    if (state.mode === "edit" && !order) errs.order = "Thứ tự hiển thị không được để trống";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const common = {
      name: name.trim(),
      grade: grade ? Number(grade) : null,
      examWeight: w ? Number(w) : null,
    };
    save.mutate(
      state.mode === "create"
        ? {
            mode: "create",
            body: {
              subjectId: state.subject.id,
              parentId: state.parent?.id ?? null,
              ...common,
              displayOrder: order ? Number(order) : null,
            },
          }
        : {
            mode: "update",
            id: state.node.id,
            body: { ...common, displayOrder: Number(order), isActive: active },
          },
      {
        onSuccess: onClose,
        onError: (err) => {
          if (
            isApiError(err) &&
            (err.code === ContentErrorCode.TOPIC_NAME_DUPLICATE ||
              err.code === ContentErrorCode.TOPIC_MAX_DEPTH)
          )
            setErrors({ name: err.message });
          else setErrors({ form: isApiError(err) ? err.message : "Không lưu được, vui lòng thử lại." });
        },
      },
    );
  };

  const title =
    state.mode === "edit"
      ? `Sửa chuyên đề`
      : state.parent
        ? `Thêm chuyên đề con của “${state.parent.name}”`
        : `Thêm chuyên đề tầng 1 · ${state.subject.name ?? ""}`;

  return (
    <>
      <DialogTitle className="pr-8 text-lg">{title}</DialogTitle>
      <DialogDescription className="mt-1 text-[13px]">
        Không đổi được môn và chuyên đề cha sau khi tạo. Chuyên đề không xóa, chỉ ẩn (vì câu hỏi đã gắn vào).
      </DialogDescription>
      <form onSubmit={submit} className="mt-4 space-y-3.5" noValidate>
        {errors.form && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {errors.form}
          </p>
        )}
        <FormRow id="topic-name" label="Tên chuyên đề" required error={errors.name}>
          <TextInput
            id="topic-name"
            autoFocus
            value={name}
            maxLength={255}
            aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? "topic-name-error" : undefined}
            onChange={(e) => setName(e.target.value)}
          />
        </FormRow>
        <div className="grid grid-cols-3 gap-3">
          <FormRow id="topic-grade" label="Lớp">
            <SmallSelect id="topic-grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">Để trống</option>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12</option>
            </SmallSelect>
          </FormRow>
          <FormRow id="topic-order" label="Thứ tự hiển thị" error={errors.order}>
            <TextInput
              id="topic-order"
              inputMode="numeric"
              value={order}
              placeholder={state.mode === "create" ? "Cuối" : undefined}
              aria-invalid={!!errors.order || undefined}
              onChange={(e) => setOrder(e.target.value.replace(/\D/g, ""))}
            />
          </FormRow>
          <FormRow id="topic-weight" label="Trọng số trong đề" error={errors.weight}>
            <TextInput
              id="topic-weight"
              inputMode="decimal"
              value={weight}
              placeholder="0–1"
              aria-invalid={!!errors.weight || undefined}
              onChange={(e) => setWeight(e.target.value)}
            />
          </FormRow>
        </div>
        {state.mode === "edit" && (
          <label className="flex items-center gap-2 text-[13px] text-slate-700">
            <Switch checked={active} onCheckedChange={setActive} label="Hiển thị với học sinh" /> Hiển thị với
            học sinh
          </label>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" size="sm" className="h-9" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" size="sm" className="h-9" disabled={save.isPending}>
            {save.isPending ? "Đang lưu…" : state.mode === "edit" ? "Lưu" : "Tạo chuyên đề"}
          </Button>
        </div>
      </form>
    </>
  );
}
