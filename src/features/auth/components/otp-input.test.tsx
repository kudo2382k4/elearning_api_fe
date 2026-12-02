import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { OtpInput } from "./otp-input";

function Harness({ onComplete }: { onComplete?: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <>
      <OtpInput value={v} onChange={setV} onComplete={onComplete} />
      <output data-testid="value">{v}</output>
    </>
  );
}

describe("OtpInput", () => {
  it("go tung so, nhay o va goi onComplete khi du 6 so", () => {
    const done = vi.fn();
    render(<Harness onComplete={done} />);
    const boxes = screen.getAllByRole("textbox");
    expect(boxes).toHaveLength(6);
    "123456".split("").forEach((d, i) => fireEvent.change(boxes[i], { target: { value: d } }));
    expect(screen.getByTestId("value").textContent).toBe("123456");
    expect(done).toHaveBeenCalledWith("123456");
  });

  it("dan ca ma, bo ky tu khong phai so", () => {
    render(<Harness />);
    const boxes = screen.getAllByRole("textbox");
    fireEvent.paste(boxes[0], { clipboardData: { getData: () => "12 34-56" } });
    expect(screen.getByTestId("value").textContent).toBe("123456");
  });

  it("Backspace xoa so", () => {
    render(<Harness />);
    const boxes = screen.getAllByRole("textbox");
    fireEvent.change(boxes[0], { target: { value: "7" } });
    fireEvent.change(boxes[1], { target: { value: "8" } });
    fireEvent.keyDown(boxes[2], { key: "Backspace" });
    expect(screen.getByTestId("value").textContent).toBe("7");
  });
});
