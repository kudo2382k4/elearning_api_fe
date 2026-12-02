"use client";

import Link from "next/link";
import { BadgeCheck, KeyRound, PencilLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PART_LABELS, SCIENCE_SUBJECTS, WEEKLY_HOURS } from "@/config/study";
import { ChangePasswordDialog } from "@/features/auth/components/change-password-dialog";
import { formatDate } from "@/lib/utils/format";
import { useProfile, useStudyProfile } from "../api";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_1fr] gap-4 py-3 text-[15px] sm:grid-cols-[14rem_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium break-words">
        {value ?? <span className="text-muted-foreground font-normal">Chưa cập nhật</span>}
      </dd>
    </div>
  );
}

export function ProfileOverview() {
  const profile = useProfile();
  const study = useStudyProfile();

  if (profile.isPending || study.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-40" />
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (profile.isError || study.isError) {
    return <p role="alert">Không tải được hồ sơ. Vui lòng tải lại trang.</p>;
  }

  const p = profile.data;
  const s = study.data;
  const part3 =
    s.part3Track === "ENGLISH"
      ? "Tiếng Anh"
      : s.part3Track === "SCIENCE"
        ? `Khoa học${
            s.scienceSubjects.length
              ? `: ${s.scienceSubjects.map((c) => SCIENCE_SUBJECTS.find((x) => x.code === c)?.label ?? c).join(", ")}`
              : ""
          }`
        : null;

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="bg-primary-soft text-primary flex size-14 items-center justify-center rounded-full text-xl font-bold">
              {p.fullName.trim().charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="text-xl font-semibold">{p.fullName}</p>
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                {p.email}
                {p.emailVerified && (
                  <BadgeCheck className="text-success size-4" aria-label="Email đã xác thực" />
                )}
              </p>
            </div>
          </div>
          <ChangePasswordDialog
            trigger={
              <Button variant="secondary">
                <KeyRound aria-hidden />
                Đổi mật khẩu
              </Button>
            }
          />
        </div>
        <dl className="mt-4 divide-y border-t">
          <Row label="Số điện thoại" value={p.phoneNumber} />
        </dl>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Hồ sơ học tập</h2>
          <Button asChild variant="ghost">
            <Link href="/hoan-thien-ho-so">
              <PencilLine aria-hidden />
              Cập nhật
            </Link>
          </Button>
        </div>
        <dl className="mt-2 divide-y">
          <Row label="Năm sinh" value={s.birthYear} />
          <Row label="Trường THPT" value={s.school} />
          <Row label="Tỉnh/Thành phố" value={s.province} />
          <Row label="Ngày thi dự kiến" value={s.expectedExamDate ? formatDate(s.expectedExamDate) : null} />
          <Row label="Phần thi thứ 3" value={part3} />
          <Row
            label="Điểm mục tiêu"
            value={
              s.targetTotal != null ? (
                <>
                  <span className="text-primary text-lg font-bold">{s.targetTotal}</span>/150
                  {s.targetMath != null && (
                    <span className="text-muted-foreground block text-sm font-normal">
                      {PART_LABELS.math} {s.targetMath} · {PART_LABELS.literature} {s.targetLiterature} ·{" "}
                      {PART_LABELS.part3} {s.targetPart3}
                    </span>
                  )}
                </>
              ) : null
            }
          />
          <Row
            label="Giờ học mỗi tuần"
            value={WEEKLY_HOURS.find((h) => h.value === s.weeklyStudyHours)?.label}
          />
        </dl>
      </Card>
    </div>
  );
}
