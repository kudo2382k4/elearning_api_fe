import { describe, expect, it } from "vitest";
import {
  flaggedRows,
  groupByPart,
  partTotal,
  proposalForEditor,
  proposalTotal,
  rowFlag,
  sortWarnings,
  subjectsOf,
} from "./lib";
import type { BlueprintDraft, BlueprintWarning, InventoryItem } from "./types";

const item = (number: number, partNo: number, extra: Partial<InventoryItem> = {}): InventoryItem => ({
  number,
  partNo,
  subjectCode: "MATH",
  questionType: "MCQ_4",
  clusterKey: "",
  difficulty: "COMPREHENSION",
  confidence: 0.9,
  page: 1,
  evidence: "",
  ...extra,
});

describe("blueprint-ai lib", () => {
  it("nhom bang ke theo phan, giu thu tu so cau", () => {
    const g = groupByPart([item(3, 2), item(2, 1), item(1, 1)]);
    expect(g.map((x) => x.partNo)).toEqual([1, 2]);
    expect(g[0].rows.map((r) => r.number)).toEqual([1, 2]);
  });

  it("tong so cau cua ma tran tinh ca chum", () => {
    const part = {
      partNo: 1,
      title: "",
      durationMinutes: 60,
      quotas: [
        { subjectCode: "MATH" as const, kind: "SINGLE" as const, quantity: 10 },
        { subjectCode: "LITERATURE" as const, kind: "CLUSTER" as const, quantity: 2, clusterSize: 5 },
      ],
    };
    expect(partTotal(part)).toBe(20);
    expect(
      proposalTotal({ code: "X", name: "x", breakSeconds: 0, isActive: false, parts: [part, part] }),
    ).toBe(40);
    expect(proposalTotal(null)).toBe(0);
  });

  it("danh dau dong theo canh bao, loi uu tien hon canh bao", () => {
    const ws: BlueprintWarning[] = [
      { level: "WARNING", code: "LOW_CONFIDENCE", message: "", partNo: null, numbers: [4] },
      { level: "ERROR", code: "NUMBER_DUPLICATE", message: "", partNo: 1, numbers: [4] },
      { level: "INFO", code: "X", message: "", partNo: 3, numbers: [] },
    ];
    const flags = flaggedRows(ws);
    expect(rowFlag(flags, item(4, 1))).toBe("ERROR");
    expect(rowFlag(flags, item(4, 2))).toBe("WARNING");
    expect(rowFlag(flags, item(5, 1))).toBeNull();
    expect(sortWarnings(ws).map((w) => w.level)).toEqual(["ERROR", "WARNING", "INFO"]);
  });

  it("liet ke mon trong bang ke, bo cau dang khac", () => {
    const s = subjectsOf([
      item(1, 1),
      item(2, 3, { subjectCode: "PHYSICS" }),
      item(3, 3, { subjectCode: "BIOLOGY", questionType: "OTHER" }),
    ]);
    expect(s.map((x) => [x.code, x.count])).toEqual([
      ["MATH", 1],
      ["PHYSICS", 1],
    ]);
  });

  it("ma tran dua vao trinh soan luon o trang thai Khong dung", () => {
    const d = {
      proposal: { code: "AI_DE_1", name: "x", breakSeconds: 0, isActive: true, parts: [] },
    } as unknown as BlueprintDraft;
    expect(proposalForEditor(d)?.isActive).toBe(false);
    expect(proposalForEditor({ proposal: null } as unknown as BlueprintDraft)).toBeNull();
  });
});
