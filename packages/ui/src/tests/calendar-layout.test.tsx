import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { page } from "vitest/browser";
import { DateTimePicker } from "../components/ui/date-time-picker";
import "../styles/globals.css";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.density;
});

it.each([
  { width: 375, height: 812, daySize: 44 },
  { width: 1280, height: 720, daySize: 32 },
])(
  "在 $width 像素宽的工作台上，日历保持七列紧凑排列且日期与星期居中对齐",
  async ({ width, height, daySize }) => {
    await page.viewport(width, height);
    document.documentElement.dataset.density = "compact";
    render(
      <DateTimePicker aria-label="预约时间" value="2028-02-10T12:30" onValueChange={() => {}} />,
    );

    await page.getByRole("button", { name: "选择日期时间" }).click();
    const dialog = page.getByRole("dialog", { name: "选择日期时间" });
    // 等待浮层缩放动效完成再读取实际布局，避免把中间动画帧误当作点击热区。
    const day = dialog.getByRole("button", { name: /2028年2月7日/ });
    await expect.poll(() => Math.round(day.element().getBoundingClientRect().width)).toBe(daySize);

    const panel = dialog.element().getBoundingClientRect();
    expect(panel.width).toBeLessThanOrEqual(daySize * 7 + 40);
    expect(panel.left).toBeGreaterThanOrEqual(0);
    expect(panel.right).toBeLessThanOrEqual(width);
    const header = dialog.getByText("一", { exact: true }).element().getBoundingClientRect();
    const button = day.element().getBoundingClientRect();
    expect(Math.abs(header.x + header.width / 2 - button.x - button.width / 2)).toBeLessThan(1);
  },
);
