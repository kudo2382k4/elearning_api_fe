"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CircleCheck,
  FlaskConical,
  Globe,
  GraduationCap,
  Info,
  Lightbulb,
  MapPin,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, IconInput } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { PROVINCES } from "@/config/provinces";
import {
  PART_LABELS,
  PART_MAX,
  SCIENCE_PICK,
  SCIENCE_SUBJECTS,
  TOTAL_MAX,
  WEEKLY_HOURS,
} from "@/config/study";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { useCompleteOnboarding, useSkipOnboarding, useUpdateStudyProfile } from "../../api";
import type { Part3Track, ScienceSubject, StudyProfile, WeeklyStudyHours } from "../../types";
import { distributeTotal, sumParts, type Parts } from "./targets";

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Nam sinh hop le theo backend: tu 10 den 60 tuoi; hien 10–30 tuoi la du cho hoc sinh / thi lai. */
function birthYearOptions() {
  const y = new Date().getFullYear();
  return Array.from({ length: 21 }, (_, i) => y - 10 - i);
}

interface AboutState {
  fullName: string;
  birthYear: string;
  school: string;
  province: string;
  expectedExamDate: string;
  part3Track: Part3Track | null;
  scienceSubjects: ScienceSubject[];
}

type AboutErrors = Partial<Record<"fullName" | "part3" | "expectedExamDate", string>>;

export function OnboardingWizard({ initial }: { initial: StudyProfile }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [about, setAbout] = useState<AboutState>({
    fullName: initial.fullName ?? "",
    birthYear: initial.birthYear ? String(initial.birthYear) : "",
    school: initial.school ?? "",
    province: initial.province ?? "",
    expectedExamDate: initial.expectedExamDate ?? "",
    part3Track: initial.part3Track,
    scienceSubjects: initial.scienceSubjects ?? [],
  });
  const [aboutErrors, setAboutErrors] = useState<AboutErrors>({});

  const hasTargets =
    initial.targetMath != null && initial.targetLiterature != null && initial.targetPart3 != null;
  const [parts, setParts] = useState<Parts>(
    hasTargets ? [initial.targetMath!, initial.targetLiterature!, initial.targetPart3!] : [35, 35, 30],
  );
  const [hours, setHours] = useState<WeeklyStudyHours>(initial.weeklyStudyHours ?? "FROM_4_TO_7");

  const update = useUpdateStudyProfile();
  const complete = useCompleteOnboarding();
  const skip = useSkipOnboarding();
  const busy = update.isPending || complete.isPending || skip.isPending;

  const fail = (e: unknown) => toast.error(isApiError(e) ? e.message : "Không lưu được, vui lòng thử lại.");

  const submitAbout = () => {
    const errors: AboutErrors = {};
    if (about.fullName.trim().length < 2) errors.fullName = "Vui lòng nhập họ và tên";
    if (about.part3Track === "SCIENCE" && about.scienceSubjects.length !== SCIENCE_PICK) {
      errors.part3 = `Vui lòng chọn đúng ${SCIENCE_PICK} môn Khoa học`;
    }
    if (about.expectedExamDate && about.expectedExamDate < todayIso()) {
      errors.expectedExamDate = "Ngày thi dự kiến phải từ hôm nay trở đi";
    }
    setAboutErrors(errors);
    if (Object.keys(errors).length) return;

    update.mutate(
      {
        fullName: about.fullName.trim(),
        birthYear: about.birthYear ? Number(about.birthYear) : undefined,
        school: about.school.trim(),
        province: about.province,
        expectedExamDate: about.expectedExamDate || undefined,
        ...(about.part3Track
          ? {
              part3Track: about.part3Track,
              scienceSubjects: about.part3Track === "SCIENCE" ? about.scienceSubjects : [],
            }
          : {}),
      },
      {
        onSuccess: () => {
          setStep(2);
          window.scrollTo({ top: 0 });
        },
        onError: fail,
      },
    );
  };

  const submitGoals = () => {
    update.mutate(
      {
        targetTotal: sumParts(parts),
        targetMath: parts[0],
        targetLiterature: parts[1],
        targetPart3: parts[2],
        weeklyStudyHours: hours,
      },
      {
        onSuccess: () =>
          complete.mutate(undefined, {
            onSuccess: () => {
              toast.success("Hồ sơ đã sẵn sàng. Bắt đầu ôn luyện thôi!");
              router.replace("/bang-dieu-khien");
            },
            onError: fail,
          }),
        onError: fail,
      },
    );
  };

  const skipForNow = () =>
    skip.mutate(undefined, { onSuccess: () => router.replace("/bang-dieu-khien"), onError: fail });

  return (
    <main className="flex min-h-dvh justify-center px-4 py-6 sm:py-10">
      <div className="bg-card w-full max-w-[960px] overflow-hidden rounded-2xl border shadow-[0_8px_40px_-16px_rgba(15,23,42,0.15)]">
        {step === 1 ? (
          <>
            <div
              className="bg-primary-soft h-2.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={2}
              aria-valuenow={1}
              aria-label="Bước 1 trên 2"
            >
              <div className="bg-success h-full w-1/2 rounded-r-full" />
            </div>
            <p className="text-foreground/70 px-6 pt-3 text-right text-sm sm:px-8">Bước 1/2</p>
            <StepAbout
              value={about}
              errors={aboutErrors}
              onChange={(patch) => {
                setAbout((s) => ({ ...s, ...patch }));
                setAboutErrors({});
              }}
            />
            <div className="flex flex-col-reverse items-stretch gap-3 border-t px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-14 sm:py-8">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="text-foreground/80"
                onClick={skipForNow}
                disabled={busy}
              >
                Bỏ qua, làm sau
              </Button>
              <Button type="button" size="lg" className="min-w-44" onClick={submitAbout} disabled={busy}>
                {update.isPending ? "Đang lưu…" : "Tiếp tục"}
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="px-6 pt-10 sm:px-14">
              <div className="text-foreground/80 flex justify-between text-base font-medium">
                <span>Bước 2 / 2</span>
                <span>Hoàn thiện hồ sơ</span>
              </div>
              <div
                className="bg-success-soft mt-3 h-2.5 rounded-full"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={2}
                aria-label="Bước 2 trên 2"
              />
            </div>
            <StepGoals parts={parts} onPartsChange={setParts} hours={hours} onHoursChange={setHours} />
            <div className="mx-6 flex items-center justify-between gap-3 border-t py-6 sm:mx-14 sm:py-8">
              <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} disabled={busy}>
                Quay lại
              </Button>
              <Button type="button" size="lg" className="min-w-40" onClick={submitGoals} disabled={busy}>
                {busy ? "Đang lưu…" : "Hoàn tất"}
                <CircleCheck aria-hidden />
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

// ============================================================================
// Buoc 1: Cho chung toi biet ve ban
// ============================================================================

function StepAbout({
  value,
  errors,
  onChange,
}: {
  value: AboutState;
  errors: AboutErrors;
  onChange: (patch: Partial<AboutState>) => void;
}) {
  const toggleSubject = (code: ScienceSubject) => {
    const picked = value.scienceSubjects;
    if (picked.includes(code)) {
      onChange({ scienceSubjects: picked.filter((c) => c !== code) });
    } else if (picked.length < SCIENCE_PICK) {
      onChange({ scienceSubjects: [...picked, code] });
    } else {
      toast.info(`Chỉ chọn ${SCIENCE_PICK} môn. Bỏ chọn một môn trước khi chọn môn khác.`);
    }
  };

  return (
    <div className="px-6 pt-4 pb-8 sm:px-14">
      <div className="text-center">
        <h1 className="text-[28px] font-bold tracking-tight sm:text-[36px]">Cho chúng tôi biết về bạn</h1>
        <p className="text-foreground/75 mt-3 text-lg">
          Thông tin này giúp cá nhân hóa lộ trình ôn luyện của bạn.
        </p>
      </div>

      <div className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field id="ob-fullName" label="Họ và tên" error={errors.fullName}>
          <IconInput
            id="ob-fullName"
            autoComplete="name"
            placeholder="Nhập họ và tên của bạn"
            leftIcon={<UserRound />}
            value={value.fullName}
            invalid={!!errors.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
          />
        </Field>
        <Field id="ob-birthYear" label="Năm sinh">
          <NativeSelect
            id="ob-birthYear"
            icon={<Calendar />}
            value={value.birthYear}
            onChange={(e) => onChange({ birthYear: e.target.value })}
          >
            <option value="">Chọn năm sinh</option>
            {birthYearOptions().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="ob-school" label="Trường THPT" className="sm:col-span-2">
          <IconInput
            id="ob-school"
            placeholder="Nhập tên trường THPT của bạn"
            leftIcon={<GraduationCap />}
            maxLength={200}
            value={value.school}
            onChange={(e) => onChange({ school: e.target.value })}
          />
        </Field>
        <Field id="ob-province" label="Tỉnh/Thành phố">
          <NativeSelect
            id="ob-province"
            icon={<MapPin />}
            value={value.province}
            onChange={(e) => onChange({ province: e.target.value })}
          >
            <option value="">Chọn Tỉnh/Thành phố</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="ob-examDate" label="Ngày thi HSA dự kiến" error={errors.expectedExamDate}>
          <IconInput
            id="ob-examDate"
            type="date"
            leftIcon={<CalendarDays />}
            min={todayIso()}
            value={value.expectedExamDate}
            invalid={!!errors.expectedExamDate}
            onChange={(e) => onChange({ expectedExamDate: e.target.value })}
          />
        </Field>
      </div>

      <hr className="my-10" />

      <fieldset>
        <legend className="text-2xl font-semibold tracking-tight">Phần thi thứ 3 bạn chọn</legend>
        <p className="text-foreground/75 mt-2 text-base">Chọn 1 trong 2 phần thi tự chọn.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2" role="radiogroup" aria-label="Phần thi thứ 3">
          <TrackCard
            selected={value.part3Track === "SCIENCE"}
            icon={<FlaskConical />}
            label="Khoa học"
            onSelect={() => onChange({ part3Track: "SCIENCE" })}
          />
          <TrackCard
            selected={value.part3Track === "ENGLISH"}
            icon={<Globe />}
            label="Tiếng Anh"
            onSelect={() => onChange({ part3Track: "ENGLISH", scienceSubjects: [] })}
          />
        </div>

        {value.part3Track === "SCIENCE" && (
          <div
            className={cn("bg-background mt-6 rounded-xl border p-5", errors.part3 && "border-destructive")}
            role="group"
            aria-labelledby="ob-sci-label"
          >
            <p id="ob-sci-label" className="flex items-center gap-2 text-[15px] font-semibold">
              <Info className="size-5" aria-hidden />
              Chọn đúng {SCIENCE_PICK} môn thi Khoa học (Đã chọn:{" "}
              <span className="text-primary">{value.scienceSubjects.length}</span>/{SCIENCE_PICK})
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {SCIENCE_SUBJECTS.map((s) => {
                const on = value.scienceSubjects.includes(s.code);
                return (
                  <button
                    key={s.code}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleSubject(s.code)}
                    className={cn(
                      "focus-visible:ring-ring rounded-full border px-5 py-2.5 text-base transition-colors focus-visible:ring-2 focus-visible:outline-none",
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card hover:border-primary/60",
                    )}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            {errors.part3 && (
              <p role="alert" className="text-destructive mt-3 text-sm">
                {errors.part3}
              </p>
            )}
          </div>
        )}
      </fieldset>
    </div>
  );
}

function TrackCard({
  selected,
  icon,
  label,
  onSelect,
}: {
  selected: boolean;
  icon: React.ReactNode;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "focus-visible:ring-ring flex flex-col items-center gap-5 rounded-xl border-2 px-6 py-8 transition-colors focus-visible:ring-2 focus-visible:outline-none",
        selected ? "border-primary bg-primary-soft/70" : "border-border bg-card hover:border-primary/50",
      )}
    >
      <span className="bg-primary-soft text-primary flex size-14 items-center justify-center rounded-full [&_svg]:size-7">
        {icon}
      </span>
      <span className="text-[26px] font-semibold">{label}</span>
    </button>
  );
}

// ============================================================================
// Buoc 2: Muc tieu cua ban
// ============================================================================

function StepGoals({
  parts,
  onPartsChange,
  hours,
  onHoursChange,
}: {
  parts: Parts;
  onPartsChange: (p: Parts) => void;
  hours: WeeklyStudyHours;
  onHoursChange: (h: WeeklyStudyHours) => void;
}) {
  const total = sumParts(parts);
  const setPart = (i: 0 | 1 | 2, raw: string) => {
    const n = raw === "" ? 0 : Math.max(0, Math.min(PART_MAX, Math.round(Number(raw) || 0)));
    const next = [...parts] as Parts;
    next[i] = n;
    onPartsChange(next);
  };

  const partFields: { i: 0 | 1 | 2; label: string }[] = [
    { i: 0, label: PART_LABELS.math },
    { i: 1, label: PART_LABELS.literature },
    { i: 2, label: PART_LABELS.part3 },
  ];

  return (
    <div className="px-6 pt-10 pb-8 sm:px-14">
      <div className="text-center">
        <h1 className="text-primary text-[30px] font-bold tracking-tight sm:text-[36px]">Mục tiêu của bạn</h1>
        <p className="text-foreground/75 mt-3 text-lg">
          Đặt mục tiêu điểm để chúng tôi đo lường tiến bộ. Thang điểm tối đa {TOTAL_MAX}.
        </p>
      </div>

      <div className="bg-background mt-10 rounded-xl border px-6 py-8 text-center sm:px-12">
        <Label htmlFor="ob-total" className="text-foreground/80 text-base font-medium">
          Tổng điểm mục tiêu
        </Label>
        <p className="text-primary mt-4 text-6xl font-extrabold tabular-nums" aria-hidden>
          {total}
        </p>
        <input
          id="ob-total"
          type="range"
          min={0}
          max={TOTAL_MAX}
          step={1}
          value={total}
          onChange={(e) => onPartsChange(distributeTotal(Number(e.target.value), parts))}
          aria-valuetext={`${total} điểm`}
          className="accent-primary mt-6 h-2 w-full cursor-pointer"
        />
        <div className="text-muted-foreground mt-2 flex justify-between text-sm">
          <span>0</span>
          <span>{TOTAL_MAX}</span>
        </div>
      </div>

      <p className="border-primary/20 bg-primary-soft text-primary mt-8 flex items-start gap-3 rounded-xl border px-5 py-4 text-base">
        <Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden />
        <span>
          <strong>Tham khảo:</strong> điểm chuẩn nhiều ngành hot dao động 100-120 điểm.
        </span>
      </p>

      <fieldset className="mt-10">
        <legend className="text-[17px] font-semibold">Mục tiêu từng phần (Tối đa {PART_MAX}/phần)</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {partFields.map(({ i, label }) => (
            <div key={i} className="space-y-2">
              <Label htmlFor={`ob-part-${i}`} className="text-foreground/80 text-sm font-normal">
                {label}
              </Label>
              <input
                id={`ob-part-${i}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={PART_MAX}
                value={parts[i]}
                onChange={(e) => setPart(i, e.target.value)}
                className="border-input bg-card focus-visible:ring-ring h-12 w-full rounded-md border px-4 text-center text-lg tabular-nums focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="mt-10 space-y-3">
        <Label htmlFor="ob-hours" className="text-[17px] font-semibold">
          Số giờ học mỗi tuần
        </Label>
        <NativeSelect
          id="ob-hours"
          value={hours}
          onChange={(e) => onHoursChange(e.target.value as WeeklyStudyHours)}
          className="h-14 text-lg"
        >
          {WEEKLY_HOURS.map((h) => (
            <option key={h.value} value={h.value}>
              {h.label}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
