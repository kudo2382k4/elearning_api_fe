import { describe, expect, it } from "vitest";
import { normalizeMath } from "./markdown";

describe("normalizeMath", () => {
  it("doi $$...$$ mot dong thanh khoi", () => {
    expect(normalizeMath("A\n\n$$x^2$$\n\nB")).toBe("A\n\n$$\nx^2\n$$\n\nB");
  });
  it("giu nguyen cong thuc trong dong va khoi da dung", () => {
    expect(normalizeMath("Cho $x$ va $$y$$ trong cau")).toBe("Cho $x$ va $$y$$ trong cau");
    expect(normalizeMath("$$\nx\n$$")).toBe("$$\nx\n$$");
  });
});
