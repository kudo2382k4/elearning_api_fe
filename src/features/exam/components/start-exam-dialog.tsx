"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertOctagon, CirclePlay, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { isApiError } from "@/lib/api/types";
import { examRoomHref, useCreateExam, useCurrentExam } from "../api";
import { ExamErrorCode, type Blueprint } from "../types";

/** Xac nhan bat dau thi toan phan; xu ly 5004 (dang co bai do) va 5010 (thieu cau hoi). */
export function StartExamDialog({
  blueprint,
  trigger,
}: {
  blueprint: Blueprint;
  trigger: React.ReactElement;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const create = useCreateExam();
  const current = useCurrentExam();
  const totalMinutes = blueprint.parts.reduce((s, p) => s + p.durationMinutes, 0);

  const start = () =>
    create.mutate(blueprint.code, {
      onSuccess: (state) => router.push(examRoomHref(state.attemptId)),
      onError: async (e) => {
        if (isApiError(e) && e.code === ExamErrorCode.EXAM_SESSION_ALREADY_OPEN) {
          const { data } = await current.refetch();
          toast.info(e.message);
          if (data) router.push(examRoomHref(data.attemptId));
          setOpen(false);
        } else if (isApiError(e) && e.code === ExamErrorCode.EXAM_INSUFFICIENT_QUESTIONS) {
          setOpen(false);
          setBankError(e.message);
        } else {
          toast.error(isApiError(e) ? e.message : "Không tạo được bài thi, vui lòng thử lại.");
        }
      },
    });

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent className="max-w-[520px]">
          <div className="px-6 pt-7 sm:px-8">
            <span className="bg-primary-soft text-primary flex size-12 items-center justify-center rounded-full">
              <ClipboardList className="size-6" aria-hidden />
            </span>
            <DialogTitle className="mt-4 text-xl">Bắt đầu bài thi toàn phần?</DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              {blueprint.name} · {totalMinutes} phút · {blueprint.parts.length} phần
            </DialogDescription>
            <ul className="text-foreground/85 mt-5 list-disc space-y-2 pl-5 text-[15px]">
              <li>Làm tuần tự từng phần; mỗi phần có đồng hồ riêng.</li>
              <li>Không quay lại phần đã nộp.</li>
              <li>Hết giờ, hệ thống tự nộp phần đang làm. Thoát ra rồi quay lại thì đồng hồ vẫn chạy.</li>
            </ul>
          </div>
          <div className="mt-6 flex justify-end gap-3 border-t px-6 py-5 sm:px-8">
            <DialogClose asChild>
              <Button variant="secondary">Để sau</Button>
            </DialogClose>
            <Button onClick={start} disabled={create.isPending}>
              <CirclePlay aria-hidden />
              {create.isPending ? "Đang tạo bài thi…" : "Vào phòng thi"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!bankError} onOpenChange={(v) => !v && setBankError(null)}>
        <DialogContent className="max-w-[480px] border-red-200 bg-red-50" hideClose>
          <div className="px-6 pt-7 sm:px-8">
            <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertOctagon className="size-6" aria-hidden />
            </span>
            <DialogTitle className="mt-4 text-xl">Chưa thể tạo đề</DialogTitle>
            <DialogDescription className="mt-2 text-[15px] text-red-800">{bankError}</DialogDescription>
          </div>
          <div className="flex justify-end px-6 py-5 sm:px-8">
            <DialogClose asChild>
              <Button>Đã hiểu</Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
