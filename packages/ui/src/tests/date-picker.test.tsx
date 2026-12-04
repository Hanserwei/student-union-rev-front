import { cleanup, render } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { DatePicker } from "../components/ui/date-picker";
import "../styles/globals.css";

function DateField(): ReactElement {
  const [value, setValue] = useState("2028-02-10");
  return <DatePicker aria-label="日期" value={value} onValueChange={setValue} timeZone="UTC" />;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("点击闰日后显示所选自然日并将焦点还给日历按钮", async () => {
  render(<DateField />);
  const trigger = page.getByRole("button", { name: "选择日期" });

  await trigger.click();
  await page.getByRole("button", { name: /2028年2月29日/ }).click();

  await expect.element(page.getByLabelText("日期", { exact: true })).toHaveValue("2028-02-29");
  await expect.element(trigger).toHaveFocus();
});

it("在月历快选年份与月份后可直接选择远期的一天", async () => {
  render(<DateField />);

  await page.getByRole("button", { name: "选择日期" }).click();
  await page.getByRole("combobox", { name: "选择年份" }).click();
  await page.getByRole("option", { name: "2033年" }).click();
  await page.getByRole("combobox", { name: "选择月份" }).click();
  await page.getByRole("option", { name: "12月" }).click();
  await page.getByRole("button", { name: /2033年12月15日/ }).click();

  await expect.element(page.getByRole("textbox", { name: "日期" })).toHaveValue("2033-12-15");
});

it("清除日期后受控值恢复为空字符串", async () => {
  render(<DateField />);

  await page.getByRole("button", { name: "选择日期" }).click();
  await page.getByRole("button", { name: "清除" }).click();

  await expect.element(page.getByRole("textbox", { name: "日期" })).toHaveValue("");
});

it("UTC 年初选择昨天仍使用上一个 UTC 自然日", async () => {
  vi.setSystemTime(new Date("2028-01-01T23:45:00Z"));
  render(<DateField />);

  await page.getByRole("button", { name: "选择日期" }).click();
  await page.getByRole("button", { name: "昨天" }).click();

  await expect.element(page.getByRole("textbox", { name: "日期" })).toHaveValue("2027-12-31");
});

it("按提交模式输入非法日期时保留草稿并展示格式错误", async () => {
  const change = vi.fn();
  render(<DatePicker aria-label="日期" commitOnBlur value="2028-02-10" onValueChange={change} />);
  const input = page.getByRole("textbox", { name: "日期" });

  await input.fill("2028-02-30");
  await userEvent.keyboard("{Enter}");

  expect(change).not.toHaveBeenCalled();
  await expect.element(input).toHaveAttribute("aria-invalid", "true");
  await expect.element(input).toHaveValue("2028-02-30");
});

it("按提交模式直接输入完整日期后回车才提交筛选值", async () => {
  const change = vi.fn();
  render(<DatePicker aria-label="日期" commitOnBlur value="2028-02-10" onValueChange={change} />);

  await page.getByRole("textbox", { name: "日期" }).fill("2028-02-29");
  expect(change).not.toHaveBeenCalled();
  await userEvent.keyboard("{Enter}");

  expect(change).toHaveBeenCalledExactlyOnceWith("2028-02-29");
});
