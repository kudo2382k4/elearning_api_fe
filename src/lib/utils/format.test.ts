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
