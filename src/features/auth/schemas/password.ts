/**
 * Chinh sach mat khau — khop PasswordPolicy.java o backend:
 * 8–72 ky tu, co chu hoa, chu thuong va chu so hoac ky tu dac biet.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export interface PasswordRule {
  id: "length" | "case" | "digitOrSymbol";
  label: string;
  test: (pw: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: "length",
    label: `Ít nhất ${PASSWORD_MIN} ký tự`,
    test: (pw) => pw.length >= PASSWORD_MIN && pw.length <= PASSWORD_MAX,
  },
  { id: "case", label: "Có chữ hoa và chữ thường", test: (pw) => /[a-z]/.test(pw) && /[A-Z]/.test(pw) },
  {
    id: "digitOrSymbol",
    label: "Có chữ số hoặc ký tự đặc biệt",
    test: (pw) => /[\d\W_]/.test(pw),
  },
];

export const isStrongEnough = (pw: string) => PASSWORD_RULES.every((r) => r.test(pw));

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface Strength {
  level: StrengthLevel;
  label: string;
}

const LABELS: Record<StrengthLevel, string> = {
  0: "",
  1: "Yếu",
  2: "Trung bình",
  3: "Khá mạnh",
  4: "Mạnh",
};

/**
 * Do manh hien thi: moi dieu kien dat duoc +1, them +1 khi da dat het va dai tu 12 ky tu
 * hoac co ca chu so lan ky tu dac biet. Chua dat het dieu kien thi toi da "Trung bình".
 */
export function passwordStrength(pw: string): Strength {
  if (!pw) return { level: 0, label: LABELS[0] };
  const passed = PASSWORD_RULES.filter((r) => r.test(pw)).length;
  let level: StrengthLevel;
  if (passed < PASSWORD_RULES.length) {
    level = passed <= 1 ? 1 : 2;
  } else {
    const bonus = pw.length >= 12 || (/\d/.test(pw) && /[\W_]/.test(pw));
    level = bonus ? 4 : 3;
  }
  return { level, label: LABELS[level] };
}

/** Thong bao loi dau tien cho form (dung trong zod). */
export function passwordProblem(pw: string): string | null {
  if (pw.length > PASSWORD_MAX) return `Mật khẩu tối đa ${PASSWORD_MAX} ký tự`;
  const failed = PASSWORD_RULES.find((r) => !r.test(pw));
  if (!failed) return null;
  if (failed.id === "length") return `Mật khẩu yếu. Yêu cầu ít nhất ${PASSWORD_MIN} ký tự.`;
  if (failed.id === "case") return "Mật khẩu cần có cả chữ hoa và chữ thường.";
  return "Mật khẩu cần có chữ số hoặc ký tự đặc biệt.";
}
