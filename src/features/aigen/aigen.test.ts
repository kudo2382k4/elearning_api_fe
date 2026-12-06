import { describe, expect, it } from "vitest";
import {
  canKeep,
  isSaved,
  needsAck,
  readyToSave,
  checkStates,
  formatSpan,
  formatTokens,
  formatUsd,
  stripExtension,
  validateFile,
} from "./config";
import { createJobSchema, toCreateJobRequest, type CreateJobForm } from "./schemas";

const form = (patch: Partial<CreateJobForm> = {}): CreateJobForm => ({
  documentId: 1,
  mode: "FROM_DOCUMENT",
  topicIds: [37],
  questionType: null,
  difficulty: null,
  grade: 12,
  count: 10,
  pageMode: "all",
  pageFrom: null,
  pageTo: null,
  note: "",
  docPages: 24,
  docIsPdf: true,
  ...patch,
});

describe("checkStates", () => {
  it("câu đạt không cảnh báo -> 5 chấm xanh", () => {
    expect(checkStates({ status: "ACCEPTED", warnings: [] })).toEqual([
      "pass",
      "pass",
      "pass",
      "pass",
      "pass",
    ]);
  });

  it("đỏ ở lớp loại câu, các lớp sau xám", () => {
    expect(checkStates({ status: "REJECTED_SOURCE", warnings: [] })).toEqual([
      "pass",
      "fail",
      "skip",
      "skip",
      "skip",
    ]);
    expect(checkStates({ status: "REJECTED_VERIFY", warnings: [] })).toEqual([
      "pass",
      "pass",
      "pass",
      "fail",
      "skip",
    ]);
    expect(checkStates({ status: "REJECTED_RULES", warnings: [] })[0]).toBe("fail");
    expect(checkStates({ status: "DUPLICATE", warnings: [] })[2]).toBe("fail");
  });

  it("cảnh báo đổi chấm tương ứng sang vàng", () => {
    const s = checkStates({
      status: "ACCEPTED",
      warnings: [
        "Chưa đối chiếu nguồn (tài liệu là ảnh hoặc bản scan)",
        "Giải lại ra 6 (không chắc chắn), khác đáp án 5",
        "Mức độ có thể chưa đúng: kiểm tra lại cho là RECOGNITION",
      ],
    });
    expect(s).toEqual(["pass", "warn", "pass", "warn", "warn"]);
  });
});

describe("duyệt câu trước khi vào ngân hàng", () => {
  it("giữ nguyên được mọi câu chưa lưu trừ câu sai quy tắc", () => {
    expect(canKeep({ status: "REJECTED_VERIFY", questionId: null })).toBe(true);
    expect(canKeep({ status: "ACCEPTED", questionId: null })).toBe(true);
    expect(canKeep({ status: "REJECTED_RULES", questionId: null })).toBe(false);
    expect(canKeep({ status: "ACCEPTED", questionId: 5 })).toBe(false);
  });

  it("câu bị loại ở bước kiểm tra cần xác nhận khi giữ", () => {
    expect(needsAck({ status: "REJECTED_SOURCE" })).toBe(true);
    expect(needsAck({ status: "DUPLICATE" })).toBe(true);
    expect(needsAck({ status: "ACCEPTED" })).toBe(false);
    expect(needsAck({ status: "REJECTED_RULES" })).toBe(false);
  });

  it("chỉ câu đã Giữ / Sửa và chưa lưu mới vào ngân hàng", () => {
    expect(readyToSave({ reviewState: "KEPT", questionId: null })).toBe(true);
    expect(readyToSave({ reviewState: "EDITED", questionId: null })).toBe(true);
    expect(readyToSave({ reviewState: "PENDING", questionId: null })).toBe(false);
    expect(readyToSave({ reviewState: "DISCARDED", questionId: null })).toBe(false);
    expect(readyToSave({ reviewState: "KEPT", questionId: 9 })).toBe(false);
    expect(isSaved({ questionId: 9 })).toBe(true);
  });
});

describe("định dạng", () => {
  it("USD", () => {
    expect(formatUsd(0.3812)).toBe("$0.38");
    expect(formatUsd("8.2")).toBe("$8.20");
    expect(formatUsd(0.004)).toBe("< $0.01");
    expect(formatUsd(0)).toBe("$0.00");
  });

  it("token rút gọn", () => {
    expect(formatTokens(1_200_000)).toBe("1,2 triệu");
    expect(formatTokens(45_000)).toBe("45 nghìn");
    expect(formatTokens(800)).toBe("800");
  });

  it("thời lượng", () => {
    expect(formatSpan("2026-12-03T10:00:00Z", "2026-12-03T10:02:15Z")).toBe("2 phút 15 giây");
    expect(formatSpan("2026-12-03T10:00:00Z", "2026-12-03T10:00:40Z")).toBe("40 giây");
    expect(formatSpan(null, null)).toBe("—");
  });

  it("bỏ đuôi tệp", () => {
    expect(stripExtension("De_cuong.Toan.pdf")).toBe("De_cuong.Toan");
  });
});

describe("validateFile", () => {
  it("nhận PDF/ảnh, chặn Word, sai đuôi, quá 20MB", () => {
    expect(validateFile({ name: "a.PDF", size: 1000 })).toBeNull();
    expect(validateFile({ name: "a.jpeg", size: 1000 })).toBeNull();
    expect(validateFile({ name: "a.docx", size: 1000 })).toContain("Word");
    expect(validateFile({ name: "a.txt", size: 1000 })).toContain("PDF");
    expect(validateFile({ name: "a.pdf", size: 21 * 1024 * 1024 })).toContain("20MB");
    expect(validateFile({ name: "a.pdf", size: 0 })).toContain("rỗng");
  });
});

describe("createJobSchema", () => {
  it("hợp lệ và đổi sang body API (bỏ khoảng trang khi chọn toàn bộ)", () => {
    const r = createJobSchema.safeParse(form({ note: "  ghi chú  " }));
    expect(r.success).toBe(true);
    expect(toCreateJobRequest(r.data!)).toEqual({
      documentId: 1,
      mode: "FROM_DOCUMENT",
      topicIds: [37],
      questionType: null,
      difficulty: null,
      grade: 12,
      count: 10,
      pageFrom: null,
      pageTo: null,
      note: "ghi chú",
    });
  });

  it("chuyên đề và số câu", () => {
    expect(createJobSchema.safeParse(form({ topicIds: [] })).success).toBe(false);
    expect(
      createJobSchema.safeParse(form({ topicIds: Array.from({ length: 11 }, (_, i) => i) })).success,
    ).toBe(false);
    expect(createJobSchema.safeParse(form({ count: 31 })).success).toBe(false);
    expect(createJobSchema.safeParse(form({ count: Number.NaN })).success).toBe(false);
  });

  it("tài liệu > 40 trang bắt buộc chọn khoảng trang ≤ 40", () => {
    expect(createJobSchema.safeParse(form({ docPages: 64 })).success).toBe(false);
    expect(
      createJobSchema.safeParse(form({ docPages: 64, pageMode: "range", pageFrom: 1, pageTo: 41 })).success,
    ).toBe(false);
    const ok = createJobSchema.safeParse(form({ docPages: 64, pageMode: "range", pageFrom: 5, pageTo: 44 }));
    expect(ok.success).toBe(true);
    expect(toCreateJobRequest(ok.data!)).toMatchObject({ pageFrom: 5, pageTo: 44 });
  });

  it("khoảng trang sai thứ tự / vượt số trang", () => {
    expect(createJobSchema.safeParse(form({ pageMode: "range", pageFrom: 10, pageTo: 5 })).success).toBe(
      false,
    );
    expect(createJobSchema.safeParse(form({ pageMode: "range", pageFrom: 1, pageTo: 30 })).success).toBe(
      false,
    );
  });

  it("ảnh không áp khoảng trang", () => {
    const r = createJobSchema.safeParse(
      form({ docIsPdf: false, docPages: 1, pageMode: "range", pageFrom: 3, pageTo: 9 }),
    );
    expect(r.success).toBe(true);
    expect(toCreateJobRequest(r.data!)).toMatchObject({ pageFrom: null, pageTo: null });
  });
});

describe("humanizeWarning", () => {
  it("đổi mã mức độ sang tiếng Việt", async () => {
    const { humanizeWarning } = await import("./config");
    expect(humanizeWarning("kiểm tra lại cho là RECOGNITION, AI soạn gắn HIGH_APPLICATION")).toBe(
      "kiểm tra lại cho là Nhận biết, AI soạn gắn Vận dụng cao",
    );
  });
});

describe("tương thích máy chủ cũ (trước V10)", () => {
  it("điền trạng thái duyệt mặc định khi máy chủ chưa trả", async () => {
    const { normalizeDetail } = await import("./api");
    const old = {
      job: { id: 1 },
      items: [
        { id: 1, questionId: 9 },
        { id: 2, questionId: null },
      ],
    } as unknown as Parameters<typeof normalizeDetail>[0];
    const d = normalizeDetail(old);
    expect(d.items.map((i) => i.reviewState)).toEqual(["KEPT", "PENDING"]);
    expect(d.items[0].originalQuestion).toBeNull();
    expect(d.itemJobs).toEqual([]);
    expect(d.job.savedCount).toBe(1);
  });
});
