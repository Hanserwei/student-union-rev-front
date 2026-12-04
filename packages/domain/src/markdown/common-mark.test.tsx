// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CommonMark } from "./common-mark";

afterEach(cleanup);

it("原始 HTML 不会创建可交互控件", () => {
  render(<CommonMark>{'<button type="button">原始控件</button>'}</CommonMark>);

  expect(screen.queryByRole("button")).toBeNull();
});

it.each([
  "http://example.org",
  "javascript:void(0)",
  "//example.org",
  "https://account@example.org",
  "/relative",
])("不合规的链接目标 %s 会降级为普通文字", (url) => {
  render(<CommonMark>{`[说明](${url})`}</CommonMark>);

  expect(screen.getByText("说明").closest("a")).toBeNull();
});

it("显式 HTTPS 外链保留目标并隔离来源", () => {
  render(<CommonMark>{"[说明](https://example.org/docs)"}</CommonMark>);

  const link = screen.getByRole("link", { name: "说明" });

  expect([link.getAttribute("href"), link.getAttribute("rel")]).toEqual([
    "https://example.org/docs",
    "noopener noreferrer",
  ]);
});

it("裸 HTTPS 网址保持为普通文字", () => {
  render(<CommonMark>{"参见 https://example.org/docs"}</CommonMark>);

  expect(screen.queryByRole("link")).toBeNull();
});

it("不安全的图片地址仅显示替代文字", () => {
  render(<CommonMark>{"![图注](http://example.org/photo)"}</CommonMark>);

  expect(screen.getByText("图注").closest("img")).toBeNull();
});
