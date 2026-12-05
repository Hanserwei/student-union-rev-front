import { cleanup, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { page } from "vitest/browser";
import { CommonMarkEditor } from "../src/lib/commonmark-editor";

afterEach(cleanup);

function FormField() {
  const [value, setValue] = useState("");
  return <CommonMarkEditor id="body" label="公告正文" value={value} onChange={setValue} />;
}

it("输入 CommonMark 源码时同步预览并保留显式 HTTPS 外链", async () => {
  render(<FormField />);
  await page
    .getByRole("textbox", { name: "公告正文" })
    .fill("## 报名安排\n\n[查看通知](https://example.org/notice)");

  const preview = within(screen.getByRole("region", { name: "实时预览" }));
  expect(await preview.findByRole("heading", { name: "报名安排", level: 2 })).toBeDefined();
  expect(preview.getByRole("link", { name: "查看通知" }).getAttribute("rel")).toBe(
    "noopener noreferrer",
  );
});

it("输入原生脚本及 HTTP 外链时预览仅保留安全的可读文本", async () => {
  render(<FormField />);
  await page
    .getByRole("textbox", { name: "公告正文" })
    .fill("<script>rawScript</script>\n\n[普通文字](http://example.org)");

  const region = screen.getByRole("region", { name: "实时预览" });
  expect(await within(region).findByText("普通文字")).toBeDefined();
  expect(within(region).queryByRole("link")).toBeNull();
  expect(region.textContent).not.toContain("rawScript");
  expect(region.querySelector("script")).toBeNull();
});

it("加粗工具栏命令将内容回写表单且保留源码焦点", async () => {
  render(<FormField />);
  await page.getByRole("button", { name: "插入加粗" }).click();

  const preview = within(screen.getByRole("region", { name: "实时预览" }));
  expect((await preview.findByText("加粗文字")).tagName).toBe("STRONG");
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "公告正文" }));
});

it("表单重新载入正文时替换源码并关联最新字段错误", async () => {
  const field = { id: "answer", label: "答案", onChange: () => {} };
  const view = render(<CommonMarkEditor {...field} value="旧答案" />);
  view.rerender(<CommonMarkEditor {...field} value="最新答案" error="请补充出处" />);

  const source = screen.getByRole("textbox", { name: "答案" });
  expect(source.textContent).toBe("最新答案");
  expect(source.getAttribute("aria-invalid")).toBe("true");
  expect(source.getAttribute("aria-describedby")?.split(" ")).toContain(
    screen.getByText("请补充出处").id,
  );
});

it("375px 窄屏切换源码与预览页签时保留草稿、编辑区高度达标且无横向溢出", async () => {
  await page.viewport(375, 812);
  render(<FormField />);

  const source = screen.getByRole("textbox", { name: "公告正文" });
  expect(source.getBoundingClientRect().height).toBeGreaterThanOrEqual(200);
  await page.getByRole("textbox", { name: "公告正文" }).fill("## 窄屏草稿\n\n保留正文内容");

  await page.getByRole("tab", { name: "预览" }).click();
  const preview = within(screen.getByRole("region", { name: "实时预览" }));
  expect(await preview.findByRole("heading", { name: "窄屏草稿", level: 2 })).toBeDefined();

  await page.getByRole("tab", { name: "源码" }).click();
  expect(screen.getByRole("textbox", { name: "公告正文" }).textContent).toContain("保留正文内容");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
});
