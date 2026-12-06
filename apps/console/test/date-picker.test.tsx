import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ConsoleDatePicker } from "../src/lib/date-picker";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function ControlledPicker({
  initial = "",
  timeZone = "UTC",
  dateOnly = false,
  commitOnBlur = false,
  onCommit,
}: {
  initial?: string;
  timeZone?: "UTC" | "local";
  dateOnly?: boolean;
  commitOnBlur?: boolean;
  onCommit?: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <label htmlFor="picker-input">测试时间</label>
      <ConsoleDatePicker
        id="picker-input"
        timeZone={timeZone}
        dateOnly={dateOnly}
        commitOnBlur={commitOnBlur}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          onCommit?.(next);
        }}
      />
    </div>
  );
}

it("UTC 模式粘贴闰日毫秒墙钟字符串应严格按 UTC 保留毫秒且不受本地时区影响", () => {
  const onCommit = vi.fn();
  render(<ControlledPicker timeZone="UTC" onCommit={onCommit} />);

  const input = screen.getByLabelText<HTMLInputElement>("测试时间");
  fireEvent.change(input, { target: { value: "2028-02-29T23:59:00.012" } });

  expect(onCommit).toHaveBeenLastCalledWith("2028-02-29T23:59:00.012");
  expect(input.value).toBe("2028-02-29T23:59:00.012");
});

it("dateOnly 模式遇到非法自然日应标记为无效并透传给表单校验", () => {
  const onCommit = vi.fn();
  render(<ControlledPicker timeZone="UTC" dateOnly onCommit={onCommit} />);

  const input = screen.getByLabelText<HTMLInputElement>("测试时间");
  fireEvent.change(input, { target: { value: "2026-02-30" } });

  expect(onCommit).toHaveBeenLastCalledWith("2026-02-30");
  expect(input.getAttribute("aria-invalid")).toBe("true");
});

it("commitOnBlur 模式在输入完成失焦后才提交合法墙钟值", () => {
  const onCommit = vi.fn();
  render(
    <ControlledPicker
      timeZone="UTC"
      dateOnly
      commitOnBlur
      initial="2026-06-01"
      onCommit={onCommit}
    />,
  );

  const input = screen.getByLabelText<HTMLInputElement>("测试时间");
  fireEvent.change(input, { target: { value: "2026-06-15" } });
  expect(onCommit).not.toHaveBeenCalled();

  fireEvent.blur(input);
  expect(onCommit).toHaveBeenCalledWith("2026-06-15");
});

it.each([
  { dateOnly: true, label: "今天 (UTC)", expected: "2030-10-16" },
  { dateOnly: false, label: "此刻 (UTC)", expected: "2030-10-16T00:02:03.419" },
])("跨过 UTC 午夜后点击 $label 应采用点击时的时间", async ({ dateOnly, label, expected }) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2030-10-15T23:59:00Z"));
  const onCommit = vi.fn();
  render(<ControlledPicker dateOnly={dateOnly} onCommit={onCommit} />);
  fireEvent.click(screen.getByLabelText("测试时间"));
  const preset = await screen.findByText(label);

  vi.setSystemTime(new Date("2030-10-16T00:02:03.419Z"));
  fireEvent.click(preset);

  expect(onCommit).toHaveBeenLastCalledWith(expected);
});
