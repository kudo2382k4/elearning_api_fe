import { describe, expect, it } from "vitest";
import type { ReviewQuestion } from "../../types";
import { matchesFilter, questionStatus } from "./exam-review-sheet";

const q = (p: Partial<ReviewQuestion>): ReviewQuestion =>
  ({ number: 1, partNo: 1, answered: true, correct: true, flagged: false, ...p }) as ReviewQuestion;

describe("loc cau xem lai", () => {
  it("trang thai dung / sai / bo trong", () => {
    expect(questionStatus(q({}))).toBe("correct");
    expect(questionStatus(q({ correct: false }))).toBe("wrong");
    expect(questionStatus(q({ answered: false, correct: false }))).toBe("blank");
  });
  it("cau sai khong gom cau bo trong", () => {
    expect(matchesFilter(q({ correct: false }), "WRONG")).toBe(true);
    expect(matchesFilter(q({ answered: false, correct: false }), "WRONG")).toBe(false);
    expect(matchesFilter(q({ answered: false, correct: false }), "BLANK")).toBe(true);
    expect(matchesFilter(q({ flagged: true }), "FLAGGED")).toBe(true);
    expect(matchesFilter(q({}), "ALL")).toBe(true);
  });
});
