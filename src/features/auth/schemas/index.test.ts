import { describe, expect, it } from "vitest";
import { changePasswordSchema, isPhone, loginSchema, registerSchema, resetPasswordSchema } from "./index";

describe("dang nhap", () => {
  it.each(["hs@email.com", "0912345678", "0912 345 678", "+84912345678"])("nhan %s", (identifier) => {
    expect(loginSchema.safeParse({ identifier, password: "x" }).success).toBe(true);
  });
  it.each(["", "abc", "12345"])("tu choi %s", (identifier) => {
    expect(loginSchema.safeParse({ identifier, password: "x" }).success).toBe(false);
  });
  it("isPhone", () => {
    expect(isPhone("0912.345.678")).toBe(true);
    expect(isPhone("0012345678")).toBe(false);
  });
});

describe("dang ky", () => {
  const base = { fullName: "Nguyễn Văn A", email: "a@b.vn", password: "Matkhau1", acceptTerms: true };
  it("hop le", () => expect(registerSchema.safeParse(base).success).toBe(true));
  it("phai dong y dieu khoan", () => {
    const r = registerSchema.safeParse({ ...base, acceptTerms: false });
    expect(r.success).toBe(false);
  });
  it("mat khau yeu bao dung loi", () => {
    const r = registerSchema.safeParse({ ...base, password: "abc" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toContain("ít nhất 8");
  });
});

describe("dat lai / doi mat khau", () => {
  it("nhap lai phai khop", () => {
    const r = resetPasswordSchema.safeParse({ newPassword: "Matkhau1", confirmPassword: "Matkhau2" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
  });
  it("mat khau moi khong trung mat khau cu", () => {
    const r = changePasswordSchema.safeParse({
      oldPassword: "Matkhau1",
      newPassword: "Matkhau1",
      confirmPassword: "Matkhau1",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.path[0] === "newPassword")).toBe(true);
  });
});
