"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertOctagon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useProfile, useStudyProfile } from "@/features/account/api";
import { isApiError } from "@/lib/api/types";
import { examRoomHref, useBlueprints, useCreateExam, useCurrentExam } from "../api";
import { ExamErrorCode, type Blueprint } from "../types";

interface PartSummaryLine {
  partNo: number;
  label: string;
  questionText: string;
  durationMinutes: number;
}

const DEFAULT_PARTS: PartSummaryLine[] = [
  { partNo: 1, label: "Tư duy định lượng", questionText: "50 câu hỏi", durationMinutes: 75 },
  { partNo: 2, label: "Tư duy định tính", questionText: "50 câu hỏi", durationMinutes: 60 },
  { partNo: 3, label: "Khoa học hoặc Tiếng Anh", questionText: "50 câu hỏi", durationMinutes: 60 },
];

const STANDARD_PART_LABELS: Record<number, string> = {
  1: "Tư duy định lượng",
  2: "Tư duy định tính",
  3: "Khoa học hoặc Tiếng Anh",
};

export function summarizeBlueprint(blueprint?: Blueprint) {
  if (!blueprint?.parts?.length) {
    return {
      partCount: 3,
      totalText: "150",
      maxText: "150",
      parts: DEFAULT_PARTS,
    };
  }

  let minTotal = 0;
  let maxTotal = 0;
  for (const p of blueprint.parts) {
    if (p.questionCount != null) {
      minTotal += p.questionCount;
      maxTotal += p.questionCount;
    } else {
      const counts = p.options?.map((o) => o.questionCount) ?? [0];
      minTotal += Math.min(...counts);
      maxTotal += Math.max(...counts);
    }
  }

  const isStandardFull = blueprint.parts.length === 3 && minTotal === 150 && maxTotal <= 151;

  const parts: PartSummaryLine[] = blueprint.parts.map((p) => {
    if (p.questionCount != null) {
      return {
        partNo: p.partNo,
        label: isStandardFull ? (STANDARD_PART_LABELS[p.partNo] ?? p.title) : p.title,
        questionText: `${p.questionCount} câu hỏi`,
        durationMinutes: p.durationMinutes,
      };
    }

    const counts = p.options?.map((o) => o.questionCount) ?? [0];
    const minCount = Math.min(...counts);
    const maxCount = Math.max(...counts);
    const questionText = isStandardFull
      ? "50 câu hỏi"
      : minCount === maxCount
        ? `${minCount} câu hỏi`
        : `${minCount}–${maxCount} câu hỏi`;

    return {
      partNo: p.partNo,
      label: isStandardFull ? (STANDARD_PART_LABELS[p.partNo] ?? p.title) : p.title,
      questionText,
      durationMinutes: p.durationMinutes,
    };
  });

  if (isStandardFull) {
    return {
      partCount: blueprint.parts.length,
      totalText: "150",
      maxText: "150",
      parts,
    };
  }

  const totalText = minTotal === maxTotal ? String(minTotal) : `${minTotal}–${maxTotal}`;
  return {
    partCount: blueprint.parts.length,
    totalText,
    maxText: String(maxTotal),
    parts,
  };
}

/** Trang huong dan lam bai truoc khi bat dau thi thu (mo phong phong thi HSA). */
export function ExamInstructionScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blueprintParam = searchParams.get("blueprint");

  const blueprints = useBlueprints();
  const profile = useProfile();
  const study = useStudyProfile();
  const current = useCurrentExam();
  const create = useCreateExam();

  const [bankError, setBankError] = useState<string | null>(null);

  const blueprint =
    blueprints.data?.find((b) => b.code === blueprintParam) ?? blueprints.data?.[0];
  const targetBlueprintCode = blueprint?.code ?? blueprintParam ?? "HSA_FULL_2026";
  const summary = summarizeBlueprint(blueprint);

  const studentCode =
    profile.data?.id != null ? String(2026000 + profile.data.id) : profile.isPending ? "…" : "—";
  const fullName =
    profile.data?.fullName ?? study.data?.fullName ?? (profile.isPending ? "…" : "—");
  const birthInfo =
    study.data?.birthYear != null ? String(study.data.birthYear) : study.isPending ? "…" : "—";

  const handleConfirmRead = () => {
    create.mutate(targetBlueprintCode, {
      onSuccess: (state) => router.push(examRoomHref(state.attemptId)),
      onError: async (e) => {
        if (isApiError(e) && e.code === ExamErrorCode.EXAM_SESSION_ALREADY_OPEN) {
          const { data } = await current.refetch();
          toast.info(e.message);
          if (data) router.push(examRoomHref(data.attemptId));
        } else if (isApiError(e) && e.code === ExamErrorCode.EXAM_INSUFFICIENT_QUESTIONS) {
          setBankError(e.message);
        } else {
          toast.error(isApiError(e) ? e.message : "Không tạo được bài thi, vui lòng thử lại.");
        }
      },
    });
  };

  return (
    <main className="min-h-dvh bg-[#e9ecef] p-3 sm:p-6">
      <div className="mx-auto min-h-[calc(100dvh-1.5rem)] w-full border border-[#c8cdd3] bg-white sm:min-h-[calc(100dvh-3rem)]">
        <div className="mx-auto grid max-w-[1140px] grid-cols-1 items-start gap-8 px-6 py-8 font-[Georgia,'Times_New_Roman',Times,serif] sm:px-10 sm:py-10 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[276px_minmax(0,1fr)] lg:gap-11 lg:px-12 lg:py-12">
          {/* Cot trai: Thong tin ca nhan */}
          <aside className="border border-[#d0d5dd] bg-white md:sticky md:top-8">
            <div className="border-b border-[#d0d5dd] bg-[#dae7f5] px-3.5 py-2">
              <h2 className="text-[14px] font-bold text-[#2b4c72]">Thông tin cá nhân</h2>
            </div>

            <div className="px-3.5 pt-3.5 pb-4">
              <dl className="space-y-2 text-[13px]">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#666666]">Mã số/TĐN:</dt>
                  <dd className="text-right font-bold text-[#111111]">{studentCode}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#666666]">Họ tên:</dt>
                  <dd className="text-right font-bold break-words text-[#111111]">{fullName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#666666]">Ngày sinh:</dt>
                  <dd className="text-right font-bold text-[#111111]">{birthInfo}</dd>
                </div>
              </dl>

              <div className="mx-auto mt-4 flex h-[138px] w-[172px] items-center justify-center overflow-hidden border border-[#c6c6c6] bg-[#eaeaea]">
                {profile.data?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.data.avatarUrl}
                    alt={fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <svg
                    viewBox="0 0 120 100"
                    className="h-24 w-28 text-[#686b5c]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="60" cy="34" r="17" />
                    <path d="M22 92c2-21 18-32 38-32s36 11 38 32H22z" />
                  </svg>
                )}
              </div>
            </div>
          </aside>

          {/* Cot phai: Huong dan lam bai */}
          <section aria-labelledby="instruction-heading">
            <header className="flex items-center gap-2.5 border-b-[1.5px] border-[#991b1b] pb-2.5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#195324] text-[10px] font-bold tracking-tight text-white"
              >
                HSA
              </span>
              <h1
                id="instruction-heading"
                className="text-[22px] leading-none font-bold tracking-wide text-[#8b1a1a] uppercase sm:text-[24px]"
              >
                HƯỚNG DẪN LÀM BÀI
              </h1>
            </header>

            <div className="mt-5 text-[15px] leading-[1.65] text-[#222222]">
              <p className="text-justify">
                Bài thi luyện tập Đánh giá năng lực (HSA) được thiết kế nhằm giúp thí sinh làm quen
                với cấu trúc đề thi, định dạng câu hỏi và thao tác làm bài trực tuyến trên máy
                tính. Bài thi bao gồm {summary.partCount} phần thi độc lập, đánh giá toàn diện các
                năng lực tư duy định lượng, tư duy định tính và kiến thức khoa học hoặc ngoại ngữ.
              </p>

              <p className="mt-4 text-justify">
                Toàn bộ bài thi có tổng cộng {summary.totalText} câu hỏi được đánh số thứ tự liên
                tục từ câu 1 đến câu {summary.maxText}. Đối với câu hỏi trắc nghiệm 4 lựa chọn (A,
                B, C, D) chỉ có một đáp án đúng duy nhất, thí sinh chọn đáp án bằng cách bấm chuột
                vào ô tròn (○) tương ứng; hệ thống sẽ ghi nhận và hiển thị thành ô tròn đen (●). Đối
                với câu hỏi điền đáp án, thí sinh nhập trực tiếp giá trị là số nguyên, số thập phân
                hoặc phân số tối giản vào ô trả lời và{" "}
                <strong className="font-bold italic">không nhập đơn vị</strong>. Mỗi câu trả lời
                đúng được tính 1 điểm; câu trả lời sai hoặc bỏ trống không bị trừ điểm (0 điểm).
              </p>

              <h2 className="mt-5 text-[15px] font-bold text-[#246822]">
                Tiến trình làm bài thi trên máy tính
              </h2>

              <p className="mt-3">
                Khi <strong className="font-bold text-[#111111]">BẮT ĐẦU</strong> làm bài, màn hình
                sẽ hiển thị phần thi thứ nhất:
              </p>

              <ul className="mt-3 list-disc space-y-2 pl-8">
                {summary.parts.map((part) => (
                  <li key={part.partNo}>
                    <strong className="font-bold text-[#111111]">
                      Phần {part.partNo}: {part.label}
                    </strong>{" "}
                    ({part.questionText}, {part.durationMinutes} phút)
                  </li>
                ))}
              </ul>

              <p className="mt-4 text-justify">
                Thí sinh làm bài lần lượt theo từng phần. Khi hết thời gian quy định của mỗi phần,
                hệ thống sẽ tự động chuyển sang phần thi tiếp theo hoặc thí sinh có thể chủ động bấm
                nút chuyển phần nếu đã hoàn thành sớm. Sau khi hoàn thành phần thi cuối cùng, thí
                sinh bấm nút nộp bài để hệ thống ghi nhận kết quả.
              </p>

              <p className="mt-4">
                Khi <strong className="font-bold text-[#991b1b]">KẾT THÚC</strong> bài thi, màn
                hình sẽ hiển thị kết quả thi của bạn.
              </p>

              <p
                aria-hidden="true"
                className="mt-5 text-center text-[14px] tracking-[0.06em] text-[#333333]"
              >
                ------***------
              </p>

              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={handleConfirmRead}
                  disabled={create.isPending}
                  className="h-[38px] min-w-[116px] cursor-pointer rounded-[4px] bg-[#2a6b23] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#22581c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2a6b23] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {create.isPending ? "Đang vào phòng thi…" : "Đã đọc"}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <Dialog open={!!bankError} onOpenChange={(v) => !v && setBankError(null)}>
        <DialogContent className="max-w-[480px] border-red-200 bg-red-50" hideClose>
          <div className="px-6 pt-7 sm:px-8">
            <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertOctagon className="size-6" aria-hidden />
            </span>
            <DialogTitle className="mt-4 text-xl">Chưa thể tạo đề</DialogTitle>
            <DialogDescription className="mt-2 text-[15px] text-red-800">
              {bankError}
            </DialogDescription>
          </div>
          <div className="flex justify-end gap-3 px-6 py-5 sm:px-8">
            <Button asChild variant="secondary">
              <Link href="/thi-thu">Về sảnh thi thử</Link>
            </Button>
            <DialogClose asChild>
              <Button>Đã hiểu</Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
