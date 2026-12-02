import { describe, expect, it } from "vitest";
import { diffWords } from "./diff";

describe("diffWords", () => {
  it("danh dau tu them / bot", () => {
    expect(diffWords("Giá trị của x là 2", "Giá trị của y là 2")).toEqual([
      { type: "same", text: "Giá trị của " },
      { type: "del", text: "x" },
      { type: "add", text: "y" },
      { type: "same", text: " là 2" },
    ]);
  });

  it("ghep lai dung van ban moi / cu", () => {
    const parts = diffWords("a b c d", "a c d e");
    expect(
      parts
        .filter((p) => p.type !== "add")
        .map((p) => p.text)
        .join(""),
    ).toBe("a b c d");
    expect(
      parts
        .filter((p) => p.type !== "del")
        .map((p) => p.text)
        .join(""),
    ).toBe("a c d e");
  });
});
