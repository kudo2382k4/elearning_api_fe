import { describe, expect, it } from "vitest";
import { practiceHref } from "./api";
import { difficultyInsight } from "./components/ability-report";
import { givenName } from "./components/dashboard";

describe("nhan xet muc do", () => {
  const stat = (
    difficulty: "RECOGNITION" | "COMPREHENSION" | "APPLICATION" | "HIGH_APPLICATION",
    correctRate: number,
    attempted = 20,
  ) => ({
    difficulty,
    attempted,
    correct: Math.round(attempted * correctRate),
    correctRate,
    avgTimeMs: 60_000,
  });

  it("nhan biet thap hon muc kho hon -> canh bao lam vo", () => {
    const text = difficultyInsight([
      stat("RECOGNITION", 0.55),
      stat("COMPREHENSION", 0.72),
      stat("APPLICATION", 0.63),
    ]);
    expect(text).toContain("NHẬN BIẾT (55%)");
    expect(text).toContain("THÔNG HIỂU (72%)");
  });

  it("giam dan theo do kho -> chi ra muc yeu nhat", () => {
    const text = difficultyInsight([
      stat("RECOGNITION", 0.9),
      stat("APPLICATION", 0.7),
      stat("HIGH_APPLICATION", 0.4),
    ]);
    expect(text).toContain("VẬN DỤNG CAO (40%)");
  });

  it("it du lieu -> khong nhan xet", () => {
    expect(difficultyInsight([stat("RECOGNITION", 0.5, 3), stat("APPLICATION", 0.9)])).toBeNull();
  });
});

describe("tien ich", () => {
  it("givenName lay tu cuoi", () => {
    expect(givenName("Trần Quang Minh")).toBe("Minh");
    expect(givenName(undefined)).toBe("");
  });
  it("practiceHref dien du query", () => {
    const href = practiceHref({
      type: "TOPIC",
      topicIds: [34, 35],
      count: 10,
      difficulties: ["RECOGNITION"],
      mode: "TIMED",
    });
    expect(href).toBe(
      "/luyen-tap/moi?type=TOPIC&topicIds=34%2C35&count=10&mode=TIMED&difficulties=RECOGNITION",
    );
  });
});
