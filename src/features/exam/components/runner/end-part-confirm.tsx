"use client";

import { Loader2 } from "lucide-react";

interface EndPartConfirmProps {
  isLastPart: boolean;
  unansweredNumbers: number[];
  flaggedNumbers: number[];
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Man xac nhan ket thuc phan thi / nop bai (giao dien nhu anh mau):
 * Giu thanh tieu de + bang cau hoi, vung noi dung trang voi thong bao va 2 nut Co / Khong.
 */
export function EndPartConfirm({
  isLastPart,
  unansweredNumbers,
  flaggedNumbers,
  submitting,
  onConfirm,
  onCancel,
}: EndPartConfirmProps) {
  return (
    <div className="flex flex-1 flex-col justify-end bg-white px-6 pb-16 pt-10 text-center font-[Georgia,'Times_New_Roman',Times,serif]">
      <div className="mx-auto max-w-2xl space-y-2.5">
        {unansweredNumbers.length > 0 && (
          <p className="text-[14px] leading-relaxed text-[#c62828]">
            Bạn chưa làm câu: {unansweredNumbers.join(", ")}
          </p>
        )}

        {flaggedNumbers.length > 0 && (
          <p className="text-[14px] leading-relaxed text-[#b91c1c]">
            Bạn đã đánh dấu xem lại câu: {flaggedNumbers.join(", ")}
          </p>
        )}

        <p className="text-[13px] text-[#111827]">
          {isLastPart
            ? "Sau khi nộp bài, bạn không thể sửa đáp án."
            : "Khi đã kết thúc phần thi, bạn sẽ không quay lại phần thi được nữa."}
        </p>

        <p className="text-[13px] text-[#111827]">
          {isLastPart ? (
            <>
              Bạn chắc chắn <strong className="font-bold uppercase">NỘP BÀI</strong>?
            </>
          ) : (
            <>
              Bạn chắc chắn <strong className="font-bold uppercase">KẾT THÚC</strong> phần thi này?
            </>
          )}
        </p>

        <div className="flex items-center justify-center gap-2.5 pt-2 font-sans">
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="inline-flex h-8 min-w-[64px] cursor-pointer items-center justify-center gap-1.5 rounded-[4px] bg-[#1246a8] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0e3685] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            Có
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="inline-flex h-8 min-w-[64px] cursor-pointer items-center justify-center rounded-[4px] bg-[#1246a8] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0e3685] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Không
          </button>
        </div>
      </div>
    </div>
  );
}
