import { describe, expect, it } from "vitest";
import { levelDistribution, part3Options, type PartDraft, type QuotaDraft } from "./blueprint-math";

const q = (
  subjectCode: QuotaDraft["subjectCode"],
  quantity: number,
  extra: Partial<QuotaDraft> = {},
): QuotaDraft => ({
  subjectCode,
  kind: "SINGLE",
  questionType: null,
  difficulty: null,
  quantity,
  clusterSize: null,
  ...extra,
});

describe("part3Options (khop Part3Options backend)", () => {
  const part: PartDraft = {
    partNo: 3,
    title: "Khoa học",
    durationMinutes: 60,
    quotas: ["PHYSICS", "CHEMISTRY", "BIOLOGY", "HISTORY", "GEOGRAPHY"]
      .map((s) => q(s as QuotaDraft["subjectCode"], 17))
      .concat([q("ENGLISH", 25, { kind: "CLUSTER", clusterSize: 2 })]),
  };

  it("sinh 10 to hop 3 mon + Tieng Anh, it mon xa hoi truoc", () => {
    const opts = part3Options(part);
    expect(opts).toHaveLength(11);
    expect(opts[0]).toMatchObject({ code: "Q01", label: "LÍ - HÓA - SINH (TỰ CHỌN)", questionCount: 51 });
    expect(opts[1]!.label).toBe("LÍ - HÓA - SỬ (TỰ CHỌN)");
    expect(opts[9]!.label).toBe("SINH - SỬ - ĐỊA (TỰ CHỌN)");
    expect(opts[10]).toMatchObject({ code: "Q11", label: "TIẾNG ANH", questionCount: 50 });
  });

  it("phan khong co mon khoa hoc -> khong co to hop", () => {
    expect(part3Options({ ...part, quotas: [q("MATH", 50)] })).toEqual([]);
  });
});

describe("levelDistribution", () => {
  it("tinh ti le cap HSA, chum / bat ky de rieng", () => {
    const d = levelDistribution({
      partNo: 1,
      title: "",
      durationMinutes: 75,
      quotas: [
        q("MATH", 10, { difficulty: "RECOGNITION" }),
        q("MATH", 20, { difficulty: "COMPREHENSION" }),
        q("MATH", 10, { difficulty: "APPLICATION" }),
        q("MATH", 10, { difficulty: "HIGH_APPLICATION" }),
        q("MATH", 2, { kind: "CLUSTER", clusterSize: 3 }),
      ],
    });
    expect(d).toMatchObject({ l1: 10, l2: 30, l3: 10, any: 6, p1: 20, p2: 60, p3: 20 });
  });
});
