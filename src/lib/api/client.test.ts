import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { toApiError } from "./client";

const axiosError = (status: number | null, data?: unknown) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(
    "x",
    "ERR",
    config,
    null,
    status === null ? undefined : { status, statusText: "", headers: {}, config, data },
  );
};

describe("toApiError", () => {
  it("giữ mã nghiệp vụ và message tiếng Việt của máy chủ", () => {
    const e = toApiError(
      axiosError(409, { code: 5010, error: "Conflict", message: "Ngân hàng chưa đủ câu" }) as never,
    );
    expect(e.status).toBe(409);
    expect(e.code).toBe(5010);
    expect(e.message).toBe("Ngân hàng chưa đủ câu");
  });
  it("mất kết nối thì báo lỗi mạng", () => {
    expect(toApiError(axiosError(null) as never).message).toContain("Không kết nối được máy chủ");
  });
});
