"use client";

import { Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Part3Option } from "../types";

/** Liet ke cac to hop phan 3 (Q01 LI - HOA - SINH ... Q11 TIENG ANH) kem so cau. */
export function Part3OptionsDialog({
  options,
  trigger,
}: {
  options: Part3Option[];
  trigger: React.ReactElement;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-[560px]">
        <div className="px-6 pt-7 pb-4 sm:px-8">
          <span className="text-part-3 flex size-12 items-center justify-center rounded-full bg-teal-50">
            <Network className="size-6" aria-hidden />
          </span>
          <DialogTitle className="mt-4 text-xl">Các tổ hợp Phần 3</DialogTitle>
          <DialogDescription className="mt-1 text-sm">
            Khi tới phần thi thứ 3, bạn chọn một trong {options.length} tổ hợp dưới đây.
          </DialogDescription>
        </div>
        <ul className="max-h-[50dvh] divide-y overflow-y-auto border-y px-6 sm:px-8">
          {options.map((o) => (
            <li key={o.code} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="flex items-center gap-3">
                <span className="text-part-3 rounded-md bg-teal-50 px-2 py-1 text-xs font-bold">
                  {o.code}
                </span>
                <span className="font-medium">{o.label}</span>
              </span>
              <span className="text-muted-foreground shrink-0 tabular-nums">{o.questionCount} câu</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-end px-6 py-5 sm:px-8">
          <DialogClose asChild>
            <Button variant="secondary">Đóng</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
