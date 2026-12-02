import type { ScienceSubject, WeeklyStudyHours } from "@/features/account/types";

/** Mon khoa hoc cua phan thi thu 3 (ma khop backend), theo thu tu hien thi. */
export const SCIENCE_SUBJECTS: { code: ScienceSubject; label: string }[] = [
  { code: "PHYSICS", label: "Vật lí" },
  { code: "CHEMISTRY", label: "Hóa học" },
  { code: "BIOLOGY", label: "Sinh học" },
  { code: "HISTORY", label: "Lịch sử" },
  { code: "GEOGRAPHY", label: "Địa lí" },
];
export const SCIENCE_PICK = 3;

export const WEEKLY_HOURS: { value: WeeklyStudyHours; label: string }[] = [
  { value: "UNDER_4", label: "Dưới 4 giờ" },
  { value: "FROM_4_TO_7", label: "4 - 7 giờ" },
  { value: "FROM_7_TO_10", label: "7 - 10 giờ" },
  { value: "FROM_10_TO_15", label: "10 - 15 giờ" },
  { value: "OVER_15", label: "Trên 15 giờ" },
];

/** Thang diem HSA: 3 phan, moi phan toi da 50, tong 150. */
export const PART_MAX = 50;
export const TOTAL_MAX = 150;

export const PART_LABELS = {
  math: "Toán và Xử lý số liệu",
  literature: "Văn học - Ngôn ngữ",
  part3: "Phần thi thứ 3",
} as const;
