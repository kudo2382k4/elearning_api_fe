import { describe, expect, it } from "vitest";
import { defaultMinutes, encouragement, formatClock, formatDurationVi, percentOf } from "./config";

describe("practice config", () => {
  it("đồng hồ", () => {
    expect(formatClock(754_000)).toBe("12:34");
    expect(formatClock(3_723_000)).toBe("1:02:03");
    expect(formatClock(-5)).toBe("00:00");
  });

  it("thời lượng tiếng Việt", () => {
    expect(formatDurationVi(750)).toBe("12 phút 30 giây");
    expect(formatDurationVi(600)).toBe("10 phút");
    expect(formatDurationVi(0)).toBe("0 giây");
    expect(formatDurationVi(null)).toBe("—");
  });

  it("phần trăm từ máy chủ hoặc tự tính", () => {
    expect(percentOf({ percent: "70.0", correctCount: 7, questionCount: 10 })).toBe(70);
    expect(percentOf({ percent: null, correctCount: 3, questionCount: 4 })).toBe(75);
    expect(percentOf({ percent: null, correctCount: null, questionCount: 0 })).toBe(0);
  });

  it("câu động viên theo mức", () => {
    expect(encouragement(85)).toContain("Rất tốt");
    expect(encouragement(60)).toContain("Khá ổn");
    expect(encouragement(30)).toContain("Đừng nản");
  });

  it("thời gian mặc định 1,5 phút/câu, trong 1–180", () => {
    expect(defaultMinutes(10)).toBe(15);
    expect(defaultMinutes(7)).toBe(11);
    expect(defaultMinutes(200)).toBe(180);
  });
});
