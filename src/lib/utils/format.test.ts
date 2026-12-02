import { describe, expect, it } from "vitest";
import { formatDuration, formatRate } from "./format";

describe("format", () => {
  it("phần trăm kiểu Việt Nam", () => {
    expect(formatRate(0.684).replace(/\s/g, "")).toBe("68,4%");
    expect(formatRate(null)).toBe("–");
  });
  it("thời lượng phút:giây", () => {
    expect(formatDuration(95_000)).toBe("1:35");
    expect(formatDuration(5_000)).toBe("0:05");
  });
});

describe("formatSecondsLong / formatScore", () => {
  it("giay -> chu", async () => {
    const { formatSecondsLong, formatScore } = await import("./format");
    expect(formatSecondsLong(52 * 60 + 10)).toBe("52 phút 10 giây");
    expect(formatSecondsLong(3600)).toBe("1 giờ");
    expect(formatSecondsLong(0)).toBe("0 giây");
    expect(formatScore(114.5)).toBe("114,5");
    expect(formatScore("102.0")).toBe("102");
    expect(formatScore(null)).toBe("–");
  });
});
