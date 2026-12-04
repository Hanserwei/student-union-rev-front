import { cleanup, render } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { DateTimePicker } from "../components/ui/date-time-picker";
import "../styles/globals.css";

function TimeField(): ReactElement {
  const [value, setValue] = useState("2028-02-10T12:30:45.123");
  return (
    <DateTimePicker aria-label="预约时间" value={value} onValueChange={setValue} timeZone="UTC" />
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("改选日期后继续设置时分时保留已有的秒和毫秒", async () => {
  render(<TimeField />);

  await page.getByRole("button", { name: "选择日期时间" }).click();
  await page.getByRole("button", { name: /2028年2月29日/ }).click();
  await page.getByRole("combobox", { name: "小时" }).click();
  await page.getByRole("option", { name: "00", exact: true }).click();
  await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
  await page.getByRole("combobox", { name: "分钟" }).click();
  await page.getByRole("option", { name: "15", exact: true }).click();

  await expect
    .element(page.getByRole("textbox", { name: "预约时间" }))
    .toHaveValue("2028-02-29T00:15:45.123");
});

it("选择此刻后将当前时刻转换为 UTC 墙钟年月日和时分", async () => {
  vi.setSystemTime(new Date("2028-12-31T23:55:00Z"));
  render(<TimeField />);

  await page.getByRole("button", { name: "选择日期时间" }).click();
  await page.getByRole("button", { name: "此刻" }).click();

  await expect
    .element(page.getByRole("textbox", { name: "预约时间" }))
    .toHaveValue("2028-12-31T23:55");
});

it("直接输入日期时间时可同时提交到毫秒的精度", async () => {
  render(<TimeField />);
  const input = page.getByRole("textbox", { name: "预约时间" });

  await input.fill("2030-10-05T09:17:38.016");

  await expect.element(input).toHaveValue("2030-10-05T09:17:38.016");
  await expect.element(input).toHaveAccessibleDescription("UTC");
});

it("清除时间后同时移除日期和时分", async () => {
  render(<TimeField />);

  await page.getByRole("button", { name: "选择日期时间" }).click();
  await page.getByRole("button", { name: "清除" }).click();

  await expect.element(page.getByRole("textbox", { name: "预约时间" })).toHaveValue("");
});
