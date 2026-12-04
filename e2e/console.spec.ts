import { expect, type Page, test } from "@playwright/test";
import { consoleSession } from "./fixtures/console-session";

async function confirmCompliance(page: Page, action: string): Promise<void> {
  const submit = page.getByRole("button", { name: action, exact: true });
  await expect(submit).toBeDisabled();
  for (const label of ["已核验主体年满 18 周岁", "已确认内容合法", "已确认获得发布授权"]) {
    const checkbox = page.getByRole("checkbox", { name: label });
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
  }
  await expect(submit).toBeEnabled();
  await submit.click();
}

test("管理员登录后切换授权城市并完成双审核，管理列表仅使用显式城市参数", async ({
  page,
  context,
}) => {
  const requests = await consoleSession(context);
  await page.goto("/admin/listings");
  await expect(page.getByRole("heading", { name: "控制台登录" })).toBeVisible();
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  const city = page.getByRole("combobox", { name: "工作城市" });
  await expect(city).toHaveValue("cd");
  await city.selectOption("cq");
  await page.getByRole("link", { name: "打开档案" }).click();
  await confirmCompliance(page, "确认档案核验");
  await expect.poll(() => requests.some((s) => s.endsWith("/verify"))).toBe(true);
  await page.getByRole("link", { name: "报告审核", exact: true }).click();
  await expect(city).toHaveValue("cq");
  await page.getByRole("link", { name: "打开报告" }).click();
  await confirmCompliance(page, "批准报告");
  await expect.poll(() => requests.some((s) => s.endsWith("/approve"))).toBe(true);
  await page.getByRole("link", { name: "车库档案", exact: true }).click();
  await page.getByRole("combobox", { name: "城市筛选" }).selectOption("cq");
  await expect(page).toHaveURL(/cityCode=cq/);
  await expect(page.getByRole("link", { name: "CQ-201" })).toBeVisible();
  await page.getByRole("link", { name: "地区站点", exact: true }).click();
  await page.getByRole("textbox", { name: "城市代码" }).fill("cd");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(page).toHaveURL(/cityCode=cd/);
  await expect(page.getByRole("cell", { name: /成都/ })).toBeVisible();
  expect(
    requests.some((s) => s.startsWith("GET /admin/listings?") && s.includes("cityCode=cq")),
  ).toBe(true);
  await expect.poll(() => requests.includes("GET /admin/regions/cities?cityCode=cd")).toBe(true);
  await expect(city).toHaveCount(0);
});

test("双标签页共享会话，登出后另一页应立即离开私有工作区", async ({ page, context }) => {
  await consoleSession(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page.getByRole("heading", { name: "档案审核" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/admin/regions");
  await expect(other.getByRole("heading", { name: "地区站点" })).toBeVisible();

  await page.getByRole("button", { name: "退出登录" }).click();

  for (const tab of [page, other]) {
    await expect(tab.getByRole("heading", { name: "控制台登录" })).toBeVisible();
    await expect(tab.getByRole("navigation", { name: "工作台" })).toHaveCount(0);
  }
});
