import { z } from "zod";
import { passwordProblem } from "./password";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(?:\+?84|0)[1-9]\d{8}$/;

/** Chuan hoa SDT de kiem tra: bo khoang trang, dau cham, gach ngang, ngoac. */
export const compactPhone = (raw: string) => raw.replace(/[\s.\-()]/g, "");

export const isEmail = (value: string) => EMAIL_RE.test(value.trim());
export const isPhone = (value: string) => PHONE_RE.test(compactPhone(value.trim()));

const email = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập email")
  .max(100, "Email tối đa 100 ký tự")
  .refine(isEmail, "Email không hợp lệ");

const newPassword = z.string().superRefine((pw, ctx) => {
  const problem = passwordProblem(pw);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email hoặc số điện thoại")
    .refine((v) => isEmail(v) || isPhone(v), "Email hoặc số điện thoại không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ và tên").max(100, "Họ và tên tối đa 100 ký tự"),
  email,
  password: newPassword,
  acceptTerms: z.boolean().refine((v) => v, "Bạn cần đồng ý với điều khoản để tiếp tục"),
});
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const verifyEmailSchema = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, "Vui lòng nhập đủ 6 chữ số"),
});
export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;

export const resetPasswordSchema = z
  .object({ newPassword, confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới") })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  })
  .refine((v) => v.newPassword !== v.oldPassword, {
    path: ["newPassword"],
    message: "Mật khẩu mới không được trùng mật khẩu hiện tại",
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
