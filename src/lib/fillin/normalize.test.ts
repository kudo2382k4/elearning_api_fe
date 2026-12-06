import { describe, expect, it } from "vitest";
import { normalizeFillIn } from "./normalize";

describe("normalizeFillIn (khop FillInAnswers backend)", () => {
  it.each([
    ["0.5", "0.5"],
    ["0,5", "0.5"],
    [".5", "0.5"],
    ["1/2", "0.5"],
    ["2/4", "0.5"],
    ["+0.50", "0.5"],
    ["-3,0", "-3"],
    ["2/6", "1/3"],
    ["-4/-8", "0.5"],
    ["3/-4", "-0.75"],
    ["10/2", "5"],
    ["007", "7"],
    ["-0", "0"],
    ["0.000", "0"],
    ["1 / 8", "0.125"],
    ["−2", "-2"],
    ["12.", "12"],
  ])("%s -> %s", (raw, expected) => {
    expect(normalizeFillIn(raw)).toBe(expected);
  });

  it.each(["", "abc", "1.000,5", "1/0", "1/2/3", "1.5/2", "1..2", "--1", null])("khong hop le: %s", (raw) => {
    expect(normalizeFillIn(raw)).toBeNull();
  });
});
