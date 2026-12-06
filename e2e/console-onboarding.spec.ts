import { expect, test } from "@playwright/test";
import { announcementId, consoleContentFixtures } from "./fixtures/console-content";
import { consoleSession } from "./fixtures/console-session";

test("管理员首次登录自动弹出入门引导，完成后刷新不再弹出，并可从顶部菜单打开专题引导", async ({
  page,
  context,
}) => {
  const requests = await consoleSession(context, { onboarding: "fresh" });

  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);

  // 首次进入总览自动启动 5 步管理员入门引导。
  await expect(page.getByText("欢迎使用运营控制台")).toBeVisible();
  await expect(page.getByText("1 / 5")).toBeVisible();

  for (const title of [
    "功能导航与空间切换",
    "总览视图与城市筛选范围",
    "卡片直达与单卡控制",
    "随时重温与主题切换",
  ]) {
    await page.getByRole("button", { name: "下一步", exact: true }).click();
    await expect(page.getByText(title)).toBeVisible();
  }

  await page.getByRole("button", { name: "完成引导", exact: true }).click();
  await expect(page.getByText("随时重温与主题切换")).toBeHidden();

  // 刷新页面后应保持静默，不再自动弹出入门引导。
  await page.reload();
  await expect(page.getByRole("heading", { name: "工作台总览" })).toBeVisible();
  await expect(page.getByText("欢迎使用运营控制台")).toHaveCount(0);

  // 通过顶部「新手引导」入口跳转至地区站点并自动打开「冷启动建站指引」。
  const guideButton = page.getByRole("button", { name: "新手引导" });
  await guideButton.click();
  await page.getByRole("menuitem", { name: /冷启动建站指引/ }).click();

  await expect(page).toHaveURL(/\/admin\/regions/);
  await expect(page.getByText("冷启动建站标准依赖链")).toBeVisible();
  await expect(page.getByText("1 / 4")).toBeVisible();

  // 按 Escape 关闭引导。
  await page.keyboard.press("Escape");
  await expect(page.getByText("冷启动建站标准依赖链")).toBeHidden();

  // 引导交互期间绝不产生除登录外的任何写请求。
  const nonLoginWrites = requests.filter(
    (entry) => !entry.startsWith("GET ") && !entry.startsWith("POST /public/auth/login"),
  );
  expect(nonLoginWrites).toEqual([]);
});

test("另一个标签页切换引导步骤时保留已完成的入门记录", async ({ page, context }) => {
  await consoleSession(context, { onboarding: "fresh" });
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page.getByText("欢迎使用运营控制台")).toBeVisible();
  const other = await context.newPage();
  await other.goto("/admin/dashboard");
  await expect(other.getByText("欢迎使用运营控制台")).toBeVisible();

  await page.getByRole("button", { name: "跳过", exact: true }).click();
  await other.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(other.getByText("功能导航与空间切换")).toBeVisible();
  await page.reload();

  await expect(page.getByRole("heading", { name: "工作台总览" })).toBeVisible();
  await expect(page.getByText("欢迎使用运营控制台")).toHaveCount(0);
});

test("带尾斜线的编辑深链在跨页引导前提示保留草稿", async ({ page, context }) => {
  await consoleSession(context);
  await consoleContentFixtures(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  await page.goto(`/admin/content/announcements/${announcementId}/`);
  const title = page.getByRole("textbox", { name: "标题", exact: true });
  await title.fill("尚未保存的标题");

  await page.getByRole("button", { name: "新手引导", exact: true }).click();
  await page.getByRole("menuitem", { name: /冷启动建站指引/ }).click();
  const confirmation = page.getByRole("dialog", { name: "离开当前页面并启动指引？" });
  await confirmation.getByRole("button", { name: "留在当前页" }).click();

  await expect(title).toHaveValue("尚未保存的标题");
});

test("纯审核员首次登录弹出审核引导，跳过后刷新静默，且菜单不暴露管理员专题", async ({
  page,
  context,
}) => {
  await consoleSession(context, {
    account: {
      userId: "reviewer-e2e-1",
      username: "reviewer",
      displayName: "成渝审核员",
      roles: ["REVIEWER"],
    },
    onboarding: "fresh",
  });

  await page.goto("/login");
  await page.getByLabel("用户名").fill("reviewer");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/review\/listings/);

  await expect(page.getByText("欢迎进入审核工作台")).toBeVisible();
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(page.getByText("先选定工作城市上下文")).toBeVisible();

  await page.getByRole("button", { name: "跳过", exact: true }).click();
  await expect(page.getByText("先选定工作城市上下文")).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { name: "档案审核" })).toBeVisible();
  await expect(page.getByText("欢迎进入审核工作台")).toHaveCount(0);

  await page.getByRole("button", { name: "新手引导" }).click();
  await expect(page.getByRole("menuitem", { name: /审核工作台指引/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /冷启动建站指引/ })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: /会员治理与调账风控/ })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: /时间基准与高危运维提示/ })).toHaveCount(0);
});

test("窄屏视口下首次进入控制台展示引导时不产生横向溢出且可正常关闭", async ({ page, context }) => {
  await consoleSession(context, { onboarding: "fresh" });
  await page.setViewportSize({ width: 375, height: 812 });

  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);

  await expect(page.getByText("欢迎使用运营控制台")).toBeVisible();
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(page.getByText("功能导航与空间切换")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

  await page.getByRole("button", { name: "关闭新手引导" }).click();
  await expect(page.getByText("功能导航与空间切换")).toBeHidden();
});
