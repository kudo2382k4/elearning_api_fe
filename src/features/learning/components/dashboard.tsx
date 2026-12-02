"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookmarkX,
  CalendarCheck2,
  CircleCheck,
  ClipboardList,
  Flame,
  Percent,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { SectionTitle } from "@/components/common/progress";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/features/account/api";
import { LatestExamCard } from "@/features/exam/components/latest-exam-card";
import { cn } from "@/lib/utils/cn";
import { formatNumber, formatRate } from "@/lib/utils/format";
import { practiceHref, useOverview, useRecommendations, wrongBookPracticeHref } from "../api";
import type { LearningOverview } from "../types";
import { AbilityDonut } from "./ability-donut";
import { RecommendationList } from "./recommendation-list";

/** Ten goi: tu cuoi cua ho ten Viet ("Trần Quang Minh" -> "Minh"). */
export const givenName = (fullName?: string) => fullName?.trim().split(/\s+/).pop() ?? "";

function streakLine(streak: number) {
  if (streak >= 2) return `Hôm nay là ngày học thứ ${streak} liên tiếp — giữ phong độ nhé!`;
  if (streak === 1) return "Bạn đã bắt đầu chuỗi ngày học — quay lại vào ngày mai để giữ nhịp nhé!";
  return "Hôm nay bạn chưa luyện tập — làm vài câu để bắt đầu chuỗi ngày học nhé!";
}

export function Dashboard() {
  const profile = useProfile();
  const overview = useOverview();
  const recs = useRecommendations(5);
  const o = overview.data;
  const isNew = o && o.totalAnswered === 0;
  const quickPractice = recs.data?.[0]
    ? practiceHref({ ...recs.data[0].suggestedPractice, mode: "LEARN" })
    : "/luyen-tap";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[30px]">
            Chào {givenName(profile.data?.fullName) || "bạn"} <span aria-hidden>👋</span>
          </h1>
          <p className="text-foreground/75 mt-2 text-[15px] sm:text-base">
            {o ? streakLine(o.streakDays) : " "}
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild size="lg">
            <Link href={quickPractice}>
              <Zap aria-hidden /> Luyện tập nhanh
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="text-primary">
            <Link href="/thi-thu">
              <CalendarCheck2 aria-hidden /> Thi thử
            </Link>
          </Button>
        </div>
      </div>

      {overview.isPending ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : overview.isError ? (
        <Card className="text-destructive p-5 text-sm" role="alert">
          Không tải được số liệu học tập. Vui lòng tải lại trang.
        </Card>
      ) : isNew ? (
        <WelcomeCard />
      ) : (
        o && <StatRow o={o} />
      )}

      {!isNew && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-8">
            <SectionTitle aside="Dựa trên lỗ hổng kiến thức">Gợi ý ôn tập hôm nay</SectionTitle>
            <div className="mt-5">
              {recs.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                </div>
              ) : (
                <RecommendationList items={recs.data ?? []} />
              )}
            </div>
          </Card>
          <Card className="p-6 lg:col-span-4">
            <SectionTitle accent="bg-mastery-solid">Năng lực theo chuyên đề</SectionTitle>
            {o ? (
              <AbilityDonut counts={o.topicsByLevel} className="mt-6" />
            ) : (
              <Skeleton className="mt-6 h-64" />
            )}
            <div className="mt-6 text-center">
              <Link
                href="/nang-luc"
                className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              >
                Xem bản đồ năng lực <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LatestExamCard />
        </div>
        {o && !isNew && (
          <div className="lg:col-span-5">
            <WeekCard o={o} />
          </div>
        )}
      </div>
    </div>
  );
}

function StatRow({ o }: { o: LearningOverview }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard
        label="Câu đã làm"
        value={formatNumber(o.totalAnswered)}
        icon={CircleCheck}
        sub={
          <span
            className={cn(
              "inline-flex items-center gap-1",
              o.answeredLast7Days ? "text-emerald-700" : "text-muted-foreground",
            )}
          >
            <TrendingUp className="size-4" aria-hidden />+{formatNumber(o.answeredLast7Days)} câu trong 7 ngày
          </span>
        }
      />
      <StatCard
        label="Độ chính xác"
        value={formatRate(o.accuracy)}
        icon={Percent}
        sub={<span className="text-muted-foreground">trên tổng số câu đã làm</span>}
      />
      <StatCard
        label="Chuỗi ngày học"
        value={o.streakDays}
        unit="ngày"
        icon={Flame}
        iconClassName="bg-orange-100 text-orange-600"
        sub={
          o.streakDays > 0 ? (
            <span className="font-medium text-orange-700">Cháy hết mình nào! 🔥</span>
          ) : (
            <span className="text-muted-foreground">Học hôm nay để bắt đầu chuỗi</span>
          )
        }
      />
      <StatCard
        label="Sổ câu sai"
        value={formatNumber(o.wrongBookActive)}
        unit="câu"
        icon={BookmarkX}
        iconClassName="bg-red-100 text-red-600"
        sub={
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">{formatNumber(o.wrongBookMastered)} câu đã thuộc</span>
            {o.wrongBookActive > 0 && (
              <Link
                href={wrongBookPracticeHref()}
                className="text-primary inline-flex items-center gap-1 font-semibold hover:underline"
              >
                Ôn ngay <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            )}
          </span>
        }
      />
    </div>
  );
}

function WelcomeCard() {
  return (
    <Card className="from-primary-soft flex flex-col gap-5 bg-gradient-to-br to-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex items-start gap-4">
        <span className="bg-primary flex size-12 shrink-0 items-center justify-center rounded-xl text-white">
          <Sparkles className="size-6" aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Chào mừng bạn đến với HSA Prep!</h2>
          <p className="text-foreground/75 mt-1 text-[15px]">
            Bắt đầu bằng một bài luyện tập 10 câu để hệ thống hiểu năng lực của bạn.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-3">
        <Button asChild>
          <Link href="/luyen-tap">Luyện tập</Link>
        </Button>
        <Button asChild variant="secondary" className="text-primary">
          <Link href="/thi-thu">
            <ClipboardList aria-hidden /> Thi thử toàn phần
          </Link>
        </Button>
      </div>
    </Card>
  );
}

/** "7 ngay qua": chi co tong so ngay co hoc (backend khong tra du lieu tung ngay). */
function WeekCard({ o }: { o: LearningOverview }) {
  const days = Math.max(0, Math.min(7, o.activeDaysLast7));
  return (
    <Card className="flex h-full flex-col p-6">
      <SectionTitle
        accent="bg-orange-700"
        aside={
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
            {days}/7 ngày có học
          </span>
        }
      >
        7 ngày qua
      </SectionTitle>
      <div className="mt-6 grid grid-cols-7 gap-2" role="img" aria-label={`${days} trên 7 ngày có học`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={cn("h-3 rounded-full", i < days ? "bg-emerald-600" : "bg-slate-200")} />
        ))}
      </div>
      <div className="bg-primary-soft/70 mt-6 flex items-center gap-4 rounded-xl p-4">
        <span className="text-primary flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
          <TrendingUp className="size-5" aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-semibold">{formatNumber(o.answeredLast7Days)} câu đã làm trong 7 ngày</p>
          <p className="text-foreground/75 mt-0.5">
            {days < 3
              ? "Học đều mỗi ngày 20 câu giúp nhớ lâu hơn"
              : "Nhịp học đều đặn — tiếp tục duy trì nhé!"}
          </p>
        </div>
      </div>
    </Card>
  );
}
