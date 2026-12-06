import { describe, expect, it } from "vitest";
import { isStrongEnough, passwordProblem, passwordStrength } from "./password";

describe("chinh sach mat khau (khop backend)", () => {
  it.each(["Matkhau1", "MatKhau@", "Abcdefg_", "HocSinh2026!"])("hop le: %s", (pw) => {
    expect(isStrongEnough(pw)).toBe(true);
    expect(passwordProblem(pw)).toBeNull();
  });

  it.each([
    ["Abc123", "ít nhất 8"],
    ["matkhau123", "chữ hoa"],
    ["MATKHAU123", "chữ hoa"],
    ["Matkhauuu", "chữ số"],
  ])("khong hop le: %s", (pw, msg) => {
    expect(isStrongEnough(pw)).toBe(false);
    expect(passwordProblem(pw)).toContain(msg);
  });

  it("toi da 72 ky tu", () => {
    expect(passwordProblem("Aa1" + "x".repeat(70))).toContain("tối đa 72");
  });
});

describe("do manh", () => {
  it("rong -> 0", () => expect(passwordStrength("").level).toBe(0));
  it("chua dat het dieu kien toi da Trung binh", () => {
    expect(passwordStrength("abc").label).toBe("Yếu");
    expect(passwordStrength("abcdefgh1").label).toBe("Trung bình");
  });
  it("dat het -> Kha manh, dai/da dang -> Manh", () => {
    expect(passwordStrength("Matkhau1").label).toBe("Khá mạnh");
    expect(passwordStrength("Matkhau1!").label).toBe("Mạnh");
    expect(passwordStrength("MatkhauRatDai1").label).toBe("Mạnh");
  });
});
