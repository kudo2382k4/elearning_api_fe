import { describe, expect, it } from "vitest";
import { distributeTotal, sumParts } from "./targets";

describe("distributeTotal", () => {
  it("giu ti le va dung tong", () => {
    const p = distributeTotal(120, [35, 35, 30]);
    expect(sumParts(p)).toBe(120);
    expect(p.every((x) => x <= 50)).toBe(true);
    expect(p[0]).toBeGreaterThanOrEqual(p[2]);
  });

  it("chua co diem thi chia deu", () => {
    expect(distributeTotal(100, [0, 0, 0])).toEqual([34, 33, 33]);
  });

  it("khong vuot 50 moi phan", () => {
    const p = distributeTotal(150, [50, 10, 10]);
    expect(p).toEqual([50, 50, 50]);
    expect(distributeTotal(140, [50, 50, 0])).toEqual([50, 50, 40]);
  });

  it("gioi han 0..150", () => {
    expect(sumParts(distributeTotal(999, [1, 1, 1]))).toBe(150);
    expect(distributeTotal(-5, [10, 10, 10])).toEqual([0, 0, 0]);
  });
});
