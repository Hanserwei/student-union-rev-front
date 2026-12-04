import { expect, test } from "@playwright/test";

test("访客直达管理探针时应返回有登录提示的工作台首页", async ({ page }) => {
  await page.goto("/admin-probe");

  await expect(page.getByRole("heading", { name: "工作台概览" })).toBeVisible();
  await expect(page.getByText("请先登录管理员账户。")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
});
