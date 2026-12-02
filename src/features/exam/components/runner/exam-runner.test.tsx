import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { examState } from "@/mocks/fixtures/student";
import { groupExamQuestions } from "../../lib/group-questions";
import { ExamRunner } from "./exam-runner";

const replaceMock = vi.fn();
const saveMutateAsync = vi.fn();
const submitMutateAsync = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock("@/components/common/markdown", () => ({
  Markdown: ({ children }: { children: string }) => <div>{children}</div>,
}));

vi.mock("@/features/account/api", () => ({
  useProfile: () => ({
    data: { id: 1, fullName: "Nguyễn Minh Anh", avatarUrl: null },
    isPending: false,
  }),
}));

vi.mock("../../api", () => ({
  examKeys: { state: (id: number) => ["exam", "state", id] },
  examResultHref: (id: number) => `/phong-thi/${id}/ket-qua`,
  useSaveAnswers: () => ({ mutateAsync: saveMutateAsync, isPending: false }),
  useSubmitExamPart: () => ({ mutateAsync: submitMutateAsync, isPending: false }),
}));

function renderRunner(partNo: number) {
  const qc = new QueryClient();
  const state = examState(110, true, partNo, false);
  return {
    state,
    ...render(
      <QueryClientProvider client={qc}>
        <ExamRunner state={state} />
      </QueryClientProvider>,
    ),
  };
}

describe("ExamRunner & groupExamQuestions", () => {
  beforeEach(() => {
    replaceMock.mockReset();
    saveMutateAsync.mockReset().mockResolvedValue({
      saved: 1,
      deadline: new Date().toISOString(),
      serverTime: new Date().toISOString(),
    });
    submitMutateAsync.mockReset().mockResolvedValue(examState(110, true, 3, true));
  });

  it("gom dung cau don va cau chum theo passageId", () => {
    const state = examState(110, true, 2, false);
    const segments = groupExamQuestions(state.current!.questions, state.current!.passages);

    expect(segments).toHaveLength(3);
    expect(segments[0].kind).toBe("single");
    expect(segments[1].kind).toBe("single");
    expect(segments[2].kind).toBe("cluster");
    if (segments[2].kind === "cluster") {
      expect(segments[2].questions.map((q) => q.number)).toEqual([53, 54]);
    }
  });

  it("hien thi ca cau don va ngu lieu chum o Phan 2, chon dap an va mo xac nhan ket thuc", async () => {
    const user = userEvent.setup();
    renderRunner(2);

    expect(screen.getByText(/Đọc đoạn trích dưới đây và trả lời 2 câu hỏi tiếp theo\./)).toBeInTheDocument();
    expect(screen.getByText("Câu 51.")).toBeInTheDocument();
    expect(screen.getByText("Câu 53.")).toBeInTheDocument();

    // Chon phuong an cho cau 51 va danh dau cau 52
    await user.click(screen.getByRole("radio", { name: /\(D\)\s*Nhiệt tình/i }));
    const flagBtns = screen.getAllByRole("button", { name: "Đánh dấu xem lại" });
    await user.click(flagBtns[1]);

    // Bam ket thuc phan thi -> hien man xac nhan
    await user.click(screen.getByRole("button", { name: "KẾT THÚC PHẦN THI" }));

    expect(screen.getByText("Bạn chưa làm câu: 52, 53, 54")).toBeInTheDocument();
    expect(screen.getByText("Bạn đã đánh dấu xem lại câu: 52")).toBeInTheDocument();
    expect(screen.getByText(/Khi đã kết thúc phần thi/)).toBeInTheDocument();

    // Bam Khong de quay lai lam tiep
    await user.click(screen.getByRole("button", { name: "Không" }));
    expect(screen.getByText("Câu 51.")).toBeInTheDocument();

    // Bam ket thuc -> Co de nop phan
    await user.click(screen.getByRole("button", { name: "KẾT THÚC PHẦN THI" }));
    await user.click(screen.getByRole("button", { name: "Có" }));

    expect(submitMutateAsync).toHaveBeenCalledWith({ attemptId: 110, partNo: 2 });
  });

  it("hien thi cau dien dap an o Phan 1", async () => {
    const user = userEvent.setup();
    renderRunner(1);

    const input = screen.getByLabelText("Đáp án:");
    await user.type(input, "4");
    expect(input).toHaveValue("4");

    await user.click(screen.getByRole("button", { name: "KẾT THÚC PHẦN THI" }));
    expect(screen.getByText("Bạn chưa làm câu: 1, 2")).toBeInTheDocument();
  });
});
