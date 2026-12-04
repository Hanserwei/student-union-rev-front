import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { detailServer } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

detailServer();

it("可空资料缺值时仅展示有值的档案字段", async () => {
  await renderRoute("/listings/CD-101");

  await screen.findByRole("heading", { name: "江岸" });
  expect(screen.getByText("26 岁")).toBeDefined();
  for (const label of ["身高", "体重", "罩杯", "公开认证日期"]) {
    expect(screen.queryByText(label)).toBeNull();
  }
});

it("禁用渠道显示暂不可用并且无法激活，可用渠道可以安全外跳", async () => {
  await renderRoute("/listings/CD-101");

  expect(
    (await screen.findByRole<HTMLButtonElement>("button", { name: /邮箱.*暂不可用/ })).disabled,
  ).toBe(true);
  const site = screen.getByRole("link", { name: "公开站点" });
  expect(site.getAttribute("href")).toBe("https://example.org/contact");
  expect(site.getAttribute("rel")).toBe("noopener noreferrer");
});

it("游客看到实拍计数和会员锁态提示", async () => {
  await renderRoute("/listings/CD-101");

  expect(await screen.findByRole("heading", { name: "会员实拍 · 共 6 项" })).toBeDefined();
  expect(screen.getByText("会员登录后可查看实拍")).toBeDefined();
});
