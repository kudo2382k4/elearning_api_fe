import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { blueprints } from "@/mocks/fixtures/student";
import { ExamInstructionScreen, summarizeBlueprint } from "./exam-instruction-screen";

const pushMock = vi.fn();
const mutateMock = vi.fn();
const refetchCurrentMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams("blueprint=HSA_FULL_2026"),
}));

vi.mock("@/features/account/api", () => ({
  useProfile: () => ({
    data: {
      id: 1,
      email: "minh@example.com",
      fullName: "Nguyễn Văn A",
      phoneNumber: null,
      avatarUrl: null,
      isActive: true,
      emailVerified: true,
      onboardingStatus: "COMPLETED",
      roles: ["USER"],
    },
    isPending: false,
  }),
  useStudyProfile: () => ({
    data: { birthYear: 2006, fullName: "Nguyễn Văn A" },
    isPending: false,
  }),
}));

vi.mock("../api", () => ({
  examRoomHref: (id: number) => `/phong-thi/${id}`,
  useBlueprints: () => ({ data: blueprints, isPending: false }),
  useCurrentExam: () => ({ data: null, refetch: refetchCurrentMock }),
  useCreateExam: () => ({ mutate: mutateMock, isPending: false }),
}));

describe("ExamInstructionScreen", () => {
  beforeEach(() => {
    pushMock.mockReset();
    mutateMock.mockReset();
    refetchCurrentMock.mockReset();
  });

  it("hien thi thong tin thi sinh va huong dan lam bai HSA chuan", () => {
    render(<ExamInstructionScreen />);

    expect(screen.getByRole("heading", { name: "Thông tin cá nhân" })).toBeInTheDocument();
    expect(screen.getByText("2026001")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("2006")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "HƯỚNG DẪN LÀM BÀI" })).toBeInTheDocument();
    expect(screen.getByText(/Phần 1: Tư duy định lượng/)).toBeInTheDocument();
    expect(screen.getByText(/Phần 2: Tư duy định tính/)).toBeInTheDocument();
    expect(screen.getByText(/Phần 3: Khoa học hoặc Tiếng Anh/)).toBeInTheDocument();
  });

  it("bam 'Đã đọc' tao bai thi va dieu huong vao phong thi", async () => {
    const user = userEvent.setup();
    mutateMock.mockImplementation((_code, opts) => {
      opts.onSuccess({ attemptId: 110 });
    });

    render(<ExamInstructionScreen />);
    await user.click(screen.getByRole("button", { name: "Đã đọc" }));

    expect(mutateMock).toHaveBeenCalledWith("HSA_FULL_2026", expect.any(Object));
    expect(pushMock).toHaveBeenCalledWith("/phong-thi/110");
  });

  it("summarizeBlueprint giu dung so cau/thoi luong cho de mini", () => {
    const qaSummary = summarizeBlueprint({
      code: "QA_MINI",
      name: "QA mini",
      description: null,
      breakSeconds: 5,
      parts: [
        { partNo: 1, title: "TOÁN HỌC", durationMinutes: 1, questionCount: 3, options: null },
        { partNo: 2, title: "NGÔN NGỮ", durationMinutes: 1, questionCount: 3, options: null },
        {
          partNo: 3,
          title: "KHOA HỌC",
          durationMinutes: 1,
          questionCount: null,
          options: [
            { code: "Q01", label: "LÍ", subjects: ["PHYSICS"], questionCount: 1 },
            { code: "Q11", label: "ANH", subjects: ["ENGLISH"], questionCount: 3 },
          ],
        },
      ],
    });

    expect(qaSummary.totalText).toBe("7–9");
    expect(qaSummary.maxText).toBe("9");
    expect(qaSummary.parts[0]).toEqual({
      partNo: 1,
      label: "TOÁN HỌC",
      questionText: "3 câu hỏi",
      durationMinutes: 1,
    });
    expect(qaSummary.parts[2].questionText).toBe("1–3 câu hỏi");
  });
});
