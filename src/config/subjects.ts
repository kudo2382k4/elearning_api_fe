/** Ma mon (khop SubjectCode cua backend) -> ten hien thi, ten ngan, phan thi. */
export const SUBJECT_META = {
  MATH: { name: "Toán học và Xử lí số liệu", short: "Toán học", part: 1 },
  LITERATURE: { name: "Văn học – Ngôn ngữ", short: "Văn học", part: 2 },
  PHYSICS: { name: "Vật lí", short: "Vật lí", part: 3 },
  CHEMISTRY: { name: "Hóa học", short: "Hóa học", part: 3 },
  BIOLOGY: { name: "Sinh học", short: "Sinh học", part: 3 },
  HISTORY: { name: "Lịch sử", short: "Lịch sử", part: 3 },
  GEOGRAPHY: { name: "Địa lí", short: "Địa lí", part: 3 },
  ENGLISH: { name: "Tiếng Anh", short: "Tiếng Anh", part: 3 },
} as const;

export type SubjectCode = keyof typeof SUBJECT_META;
export const SUBJECT_CODES = Object.keys(SUBJECT_META) as SubjectCode[];

export const isSubjectCode = (v: string | null | undefined): v is SubjectCode => !!v && v in SUBJECT_META;

export const subjectShort = (code: string | null | undefined) =>
  isSubjectCode(code) ? SUBJECT_META[code].short : (code ?? "");

export const subjectPart = (code: string | null | undefined) =>
  isSubjectCode(code) ? SUBJECT_META[code].part : 0;

/** Lop mau theo phan thi (token --part-1/2/3), dung cho chip mon / thanh diem. */
export const PART_STYLE = {
  1: { text: "text-part-1", bg: "bg-part-1", soft: "bg-blue-50 text-part-1", ring: "stroke-part-1" },
  2: { text: "text-part-2", bg: "bg-part-2", soft: "bg-purple-50 text-part-2", ring: "stroke-part-2" },
  3: { text: "text-part-3", bg: "bg-part-3", soft: "bg-teal-50 text-part-3", ring: "stroke-part-3" },
  0: {
    text: "text-muted-foreground",
    bg: "bg-muted-foreground",
    soft: "bg-muted text-muted-foreground",
    ring: "stroke-muted-foreground",
  },
} as const;

export const partStyle = (part: number) =>
  PART_STYLE[(part in PART_STYLE ? part : 0) as keyof typeof PART_STYLE];
export const subjectStyle = (code: string | null | undefined) => partStyle(subjectPart(code));
