import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { examState } from "@/mocks/fixtures/student";
import { PartWaitingScreen } from "./part-waiting-screen";

const mutateMock = vi.fn();

vi.mock("@/features/account/api", () => ({
  useProfile: () => ({
    data: {
      id: 1,
      email: "minh@example.com",
      fullName: "Nguyễn Văn Minh",
      phoneNumber: null,
      avatarUrl: null,
      isActive: true,
      emailVerified: true,
      onboardingStatus: "COMPLETED",
      roles: ["USER"],
    },
    isPending: false,
  }),
}));

vi.mock("../api", () => ({
  useStartExamPart: () => ({ mutate: mutateMock, isPending: false }),
}));

describe("PartWaitingScreen", () => {
  beforeEach(() => {
    mutateMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hien thi man cho phan 1 voi du 3 phan va nut BAT DAU", () => {
    const state = examState(110, true, 1, true);
    render(<PartWaitingScreen state={state} />);

    expect(screen.getByText("Bài thi bao gồm các phần:")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "TOÁN HỌC VÀ XỬ LÝ SỐ LIỆU (TƯ DUY ĐỊNH LƯỢNG)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Thời gian hoàn thành phần thi thứ nhất: 75 phút")).toBeInTheDocument();
    expect(screen.getByText("Tổng điểm phần thi tư duy định lượng: 50 điểm")).toBeInTheDocument();
    expect(screen.getByText("Phần 1 tự động bắt đầu sau 120 giây.")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "BẮT ĐẦU" })).toBeInTheDocument();
  });

  it("gach ngang phan da lam xong khi cho sang phan 2", () => {
    const state = examState(110, true, 2, true);
    render(<PartWaitingScreen state={state} />);

    const partList = screen.getByRole("list", { name: "Các phần của bài thi" });
    const items = partList.querySelectorAll("li");
    expect(items[0]).toHaveClass("line-through");
    expect(items[1]).not.toHaveClass("line-through");
    expect(
      screen.getByRole("heading", { name: "NGÔN NGỮ - VĂN HỌC (TƯ DUY ĐỊNH TÍNH)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Thời gian hoàn thành phần thi thứ hai: 60 phút")).toBeInTheDocument();
  });

  it("bam BAT DAU goi startPart de bat dau tinh gio", async () => {
    const user = userEvent.setup();
    const state = examState(110, true, 1, true);
    render(<PartWaitingScreen state={state} />);

    await user.click(screen.getByRole("button", { name: "BẮT ĐẦU" }));

    expect(mutateMock).toHaveBeenCalledWith(
      { attemptId: 110, partNo: 1, part3Option: undefined },
      expect.any(Object),
    );
  });

  it("tu dong goi startPart khi dem nguoc ve 0", () => {
    vi.useFakeTimers();
    const state = { ...examState(110, true, 1, true), breakSeconds: 2 };
    render(<PartWaitingScreen state={state} />);

    expect(mutateMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2200);
    });

    expect(mutateMock).toHaveBeenCalledTimes(1);
    expect(mutateMock).toHaveBeenCalledWith(
      { attemptId: 110, partNo: 1, part3Option: undefined },
      expect.any(Object),
    );
  });
});
