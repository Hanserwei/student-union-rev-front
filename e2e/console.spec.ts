import { expect, type Page, test } from "@playwright/test";
import { pickAntdSelectOption } from "./fixtures/antd-select";
import { announcementId, consoleContentFixtures, memberId } from "./fixtures/console-content";
import { consoleSession } from "./fixtures/console-session";

async function confirmCompliance(page: Page, action: string): Promise<void> {
  const submit = page.getByRole("button", { name: action, exact: true });
  const compliance = page.getByRole("group", { name: "逐项合规确认" });
  await expect(compliance.getByRole("checkbox")).toHaveCount(2);
  for (const label of ["已确认内容合法", "已确认获得发布授权"]) {
    await expect(submit).toBeDisabled();
    const checkbox = compliance.getByRole("checkbox", { name: label });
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
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  await page.getByRole("link", { name: "档案审核", exact: true }).click();
  const city = page.getByRole("combobox", { name: "工作城市" });
  await city.click();
  await expect(page.getByRole("option", { name: "成都", selected: true })).toHaveCount(1);
  await city.press("Escape");
  await pickAntdSelectOption(page, page, "工作城市", "重庆");
  await page.getByRole("link", { name: "打开档案" }).click();
  await confirmCompliance(page, "确认档案核验");
  await expect.poll(() => requests.some((s) => s.endsWith("/verify"))).toBe(true);
  await page.getByRole("link", { name: "报告审核", exact: true }).click();
  await city.click();
  await expect(page.getByRole("option", { name: "重庆", selected: true })).toHaveCount(1);
  await city.press("Escape");
  await page.getByRole("link", { name: "打开报告" }).click();
  await confirmCompliance(page, "批准报告");
  await expect.poll(() => requests.some((s) => s.endsWith("/approve"))).toBe(true);
  await page.getByRole("link", { name: "车库档案", exact: true }).click();
  await pickAntdSelectOption(page, page, "城市筛选", /重庆/);
  await expect(page).toHaveURL(/cityCode=cq/);
  await expect(page.getByRole("link", { name: "CQ-201" })).toBeVisible();
  await page.getByRole("link", { name: "地区站点", exact: true }).click();
  await page.getByRole("textbox", { name: "城市代码" }).fill("cd");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(page).toHaveURL(/cityCode=cd/);
  await expect(page.getByRole("cell", { name: "成都 cd", exact: true })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "工作台总览" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/admin/regions");
  await expect(other.getByRole("heading", { name: "地区站点" })).toBeVisible();

  await page.getByRole("button", { name: "退出登录" }).click();

  for (const tab of [page, other]) {
    await expect(tab.getByRole("heading", { name: "控制台登录" })).toBeVisible();
    await expect(tab.getByRole("navigation", { name: "工作台" })).toHaveCount(0);
  }
});

test("管理员编辑公告并校验预览后，可从会员治理进入目标审计并查看操作详情", async ({
  page,
  context,
}) => {
  await consoleSession(context);
  await consoleContentFixtures(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();

  await page.getByRole("link", { name: "公告管理", exact: true }).click();
  await page.getByRole("link", { name: "夏季服务时间" }).click();
  await expect(page).toHaveURL(new RegExp(announcementId));
  const editor = page.getByRole("textbox", { name: "正文", exact: true });
  await editor.fill("## 暑期开放安排");
  await expect(page.getByRole("heading", { name: "暑期开放安排", level: 2 })).toBeVisible();
  const saved = page.waitForResponse(
    (r) => r.request().method() === "PUT" && r.url().includes(announcementId),
  );
  await page.getByRole("button", { name: "保存公告" }).click();
  expect((await saved).ok()).toBe(true);

  await page.getByRole("link", { name: "会员治理", exact: true }).click();
  await page.getByRole("link", { name: "刘云" }).click();
  await expect(page.getByRole("heading", { name: "治理操作" })).toBeVisible();
  await page.getByRole("link", { name: "作为目标的审计" }).click();

  await expect(page.getByLabel("目标 ID")).toHaveValue(memberId);
  await pickAntdSelectOption(page, page, "动作", "USER_ACTIVATED");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(page).toHaveURL(/action=USER_ACTIVATED/);
  await page.getByRole("cell", { name: "按会员申请恢复账号" }).click();
  await expect(page.getByRole("dialog", { name: "审计详情" })).toContainText(
    '"accountStatus": "ACTIVE"',
  );
});

test("窄屏公告编辑器在源码和预览间切换时保留草稿与输入区域", async ({ page, context }) => {
  await consoleSession(context);
  await consoleContentFixtures(context);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await page.getByRole("link", { name: "公告管理", exact: true }).click();
  await page.getByRole("link", { name: "夏季服务时间" }).click();

  const editor = page.getByRole("textbox", { name: "正文", exact: true });
  await editor.fill("## 迎新日程");
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(page.getByRole("heading", { name: "迎新日程" })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(editor).toHaveText("## 迎新日程");
  expect((await editor.boundingBox())?.height).toBeGreaterThanOrEqual(200);
  await page.getByRole("tab", { name: "预览" }).click();
  await expect(page.getByRole("heading", { name: "迎新日程" })).toBeVisible();
  await expect(editor).toBeHidden();
  await page.getByRole("tab", { name: "源码" }).click();
  await expect(editor).toHaveText("## 迎新日程");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("行内发布按钮打开预约弹窗后，选择时分并按 Escape 可返回同一份草稿", async ({
  page,
  context,
}) => {
  await consoleSession(context);
  await consoleContentFixtures(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await page.getByRole("link", { name: "公告管理", exact: true }).click();
  const publish = page
    .getByRole("group", { name: "夏季服务时间操作" })
    .getByRole("button", { name: "发布", exact: true });
  await publish.click();

  const dialog = page.getByRole("dialog", { name: "发布夏季服务时间" });
  const field = dialog.getByRole("textbox", { name: "预约发布时间（UTC，可选）" });
  await field.pressSequentially("2030-04-15T09:30:12.125");
  await expect(field).toHaveValue("2030-04-15T09:30:12.125");
  const hourList = page.getByRole("listbox", { name: "选择时" });
  await expect(hourList).toBeVisible();
  await hourList.getByRole("option", { name: "13小时", exact: true }).click();
  await page.keyboard.press("Escape");

  await expect(hourList).toBeHidden();
  await expect(field).toHaveValue("2030-04-15T13:30:12.125");
  await dialog.getByRole("button", { name: "取消", exact: true }).click();
  await expect(publish).toBeFocused();
});
