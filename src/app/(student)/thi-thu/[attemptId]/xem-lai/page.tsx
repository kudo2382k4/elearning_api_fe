import { redirect } from "next/navigation";

/** Duong dan cu: xem lai bai thi nay nam o phong thi (/phong-thi/[id]/xem-lai). */
export default async function LegacyReviewPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  redirect(`/phong-thi/${encodeURIComponent(attemptId)}/xem-lai`);
}
