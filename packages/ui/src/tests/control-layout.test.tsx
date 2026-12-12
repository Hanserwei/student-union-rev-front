import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button, Input, Textarea } from "../index";
import "../styles/globals.css";

afterEach(cleanup);

it("手机端的控件热区至少 44px，聚焦文本输入时保持 16px 字号", async () => {
  await page.viewport(390, 844);
  render(
    <>
      <Button>确认</Button>
      <Button size="icon" aria-label="返回" />
      <Input aria-label="标题" />
      <Textarea aria-label="内容" />
    </>,
  );

  for (const control of [...page.getByRole("button").all(), ...page.getByRole("textbox").all()]) {
    const rect = control.element().getBoundingClientRect();
    expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
  }
  for (const field of page.getByRole("textbox").all()) {
    await field.click();
    expect(Number.parseFloat(getComputedStyle(field.element()).fontSize)).toBeGreaterThanOrEqual(
      16,
    );
  }
});

it("键盘切换到主按钮和输入框时显示实线焦点轮廓", async () => {
  render(
    <>
      <Button>确认</Button>
      <Input aria-label="标题" />
    </>,
  );

  for (const control of [page.getByRole("button"), page.getByRole("textbox")]) {
    await userEvent.tab();
    await expect.element(control).toHaveFocus();
    expect(getComputedStyle(control.element()).outlineStyle).toBe("solid");
  }
});
