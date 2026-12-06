"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/types";
import { useQuestion } from "../../api";
import { STATUS_META } from "../../config";
import { QuestionEditor } from "./question-editor";

export function NewQuestionScreen() {
  const passageId = Number(useSearchParams().get("passageId")) || null;
  return <QuestionEditor key={passageId ?? "new"} initialPassageId={passageId} />;
}

export function EditQuestionScreen() {
  const id = Number(useParams<{ questionId: string }>().questionId) || null;
  const q = useQuestion(id);
  if (q.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (q.isError || !q.data) {
    return <ErrorBox message={isApiError(q.error) ? q.error.message : "Không tải được câu hỏi."} />;
  }
  const status = q.data.status;
  if (status === "IN_REVIEW" || status === "RETIRED") {
    return (
      <ErrorBox
        message={`Câu #${q.data.id} đang ở trạng thái "${STATUS_META[status].label}" nên không sửa được.${status === "IN_REVIEW" ? " Rút về nháp trước khi sửa." : ""}`}
        href={`/admin/cau-hoi/${q.data.id}`}
        hrefLabel="Về trang chi tiết"
      />
    );
  }
  // key theo phien ban + thoi diem cap nhat: tai lai form khi cau doi o noi khac
  return <QuestionEditor key={`${q.data.id}-${q.data.updatedAt}`} question={q.data} />;
}

function ErrorBox({
  message,
  href = "/admin/cau-hoi",
  hrefLabel = "Về ngân hàng câu hỏi",
}: {
  message: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto mt-10 max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center"
    >
      <p className="text-sm text-slate-800">{message}</p>
      <Link href={href} className="text-primary mt-3 inline-block text-sm hover:underline">
        {hrefLabel}
      </Link>
    </div>
  );
}
