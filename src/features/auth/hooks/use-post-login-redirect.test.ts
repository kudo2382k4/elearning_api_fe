import { describe, expect, it } from "vitest";
import { maskEmail } from "../components/verify-email-form";
import { safeNext } from "./use-post-login-redirect";

describe("safeNext", () => {
  it("chi nhan duong dan noi bo", () => {
    expect(safeNext("/luyen-tap")).toBe("/luyen-tap");
    expect(safeNext("https://evil.com")).toBeNull();
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("/\\evil.com")).toBeNull();
    expect(safeNext(null)).toBeNull();
  });
});

describe("maskEmail", () => {
  it("giu 2 ky tu dau", () => {
    expect(maskEmail("hocsinh@email.com")).toBe("ho****@email.com");
    expect(maskEmail("a@b.vn")).toBe("a****@b.vn");
  });
});
