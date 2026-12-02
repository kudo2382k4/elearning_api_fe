export type OnboardingStatus = "PENDING" | "COMPLETED" | "SKIPPED";
export type Part3Track = "SCIENCE" | "ENGLISH";
export type WeeklyStudyHours = "UNDER_4" | "FROM_4_TO_7" | "FROM_7_TO_10" | "FROM_10_TO_15" | "OVER_15";
export type ScienceSubject = "PHYSICS" | "CHEMISTRY" | "BIOLOGY" | "HISTORY" | "GEOGRAPHY";

/** GET /api/v1/profile */
export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  emailVerified: boolean;
  onboardingStatus: OnboardingStatus;
  roles: string[];
}

/** GET/PATCH /api/v1/profile/study */
export interface StudyProfile {
  fullName: string;
  birthYear: number | null;
  school: string | null;
  province: string | null;
  /** yyyy-MM-dd */
  expectedExamDate: string | null;
  part3Track: Part3Track | null;
  scienceSubjects: ScienceSubject[];
  targetTotal: number | null;
  targetMath: number | null;
  targetLiterature: number | null;
  targetPart3: number | null;
  weeklyStudyHours: WeeklyStudyHours | null;
  onboardingStatus: OnboardingStatus;
}

/** PATCH: truong khong gui (undefined) giu nguyen; school/province "" de xoa. */
export type StudyProfileUpdate = Partial<Omit<StudyProfile, "onboardingStatus">>;
