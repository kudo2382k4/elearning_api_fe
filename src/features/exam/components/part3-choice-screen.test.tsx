import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { blueprints } from "@/mocks/fixtures/student";
import { Part3ChoiceScreen } from "./part3-choice-screen";

vi.mock("@/features/account/api", () => ({
  useProfile: () => ({
    data: { id: 1, fullName: "Nguyễn Văn A", avatarUrl: null },
    isPending: false,
  }),
}));

describe("Part3ChoiceScreen", () => {
  const options = blueprints[0].parts[2].options!;

  it("hien thi danh sach to hop va mac dinh chon muc dau tien", () => {
    render(
      <Part3ChoiceScreen
        blueprintName="Thi thử HSA toàn phần 2026"
        options={options}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByText("Kích chọn một trong các phần thi sau đây")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Q01: LÍ - HÓA - SINH/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: /Q11: TIẾNG ANH/i })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("doi to hop va xac nhan goi onConfirm voi to hop da chon", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <Part3ChoiceScreen
        blueprintName="Thi thử HSA toàn phần 2026"
        options={options}
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole("radio", { name: /Q11: TIẾNG ANH/i }));
    await user.click(screen.getByRole("button", { name: "XÁC NHẬN" }));

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ code: "Q11" }));
  });
});
