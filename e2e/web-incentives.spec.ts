import { expect, type Page, test } from "@playwright/test";
import { mockMemberSession } from "./fixtures/member-session";

async function login(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("用户名", { exact: true }).fill("member01");
  await page.getByLabel("密码", { exact: true }).fill("TestMember2026");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page.getByRole("heading", { name: "林同学" })).toBeVisible();
}

async function fits(page: Page, width: number): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    width,
  );
}

for (const dark of [false, true]) {
  const width = dark ? 375 : 390;
  test(`会员在 ${width}px ${dark ? "暗色" : "亮色"}手机上领取任务奖励、查看排行并追加出价`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: dark ? 812 : 844 });
    await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
    await mockMemberSession(page.context());
    await login(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", dark ? "dark" : "light");
    const assets = page.getByRole("region", { name: "积分与信誉资产" });
    await expect(assets.getByText("120", { exact: true })).toBeVisible();
    await expect(assets.getByText("初露锋芒")).toBeVisible();
    await fits(page, width);

    await page.getByRole("link", { name: "徽章殿堂" }).click();
    await expect(page.getByRole("heading", { name: "初露锋芒" })).toBeVisible();
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("link", { name: "任务中心" }).click();
    await page.getByRole("button", { name: "领取奖励" }).click();
    await expect(page.getByRole("button", { name: "已领取", exact: true })).toBeDisabled();
    await fits(page, width);
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await expect(assets.getByText("140", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "发言排行" }).click();
    const chart = page.getByRole("figure", { name: "七日发言趋势图" });
    await expect(chart.getByRole("application")).toBeVisible();
    await expect(chart.getByText("12-04", { exact: true })).toBeVisible();
    const days = page.getByRole("list", { name: "七日发言明细" });
    await expect(days.getByRole("listitem")).toHaveCount(7);
    await expect(days.getByText("待结算")).toBeVisible();
    await page.getByRole("button", { name: "奖励规则" }).click();
    const rules = page.getByRole("dialog", { name: "日榜奖励规则" });
    await expect(rules.getByText("其余有发言参榜者")).toBeVisible();
    await fits(page, width);
    await rules.getByRole("button", { name: "关闭奖励规则" }).click();
    await page.getByRole("button", { name: "返回", exact: true }).click();

    await page.getByRole("link", { name: "积分竞拍" }).click();
    await page.getByRole("link", { name: /秋季观展名额/ }).click();
    await expect(page.getByText(/最后 60 秒出价延长 30 秒/)).toBeVisible();
    await page.getByRole("button", { name: "我要出价" }).click();
    const bid = page.getByRole("dialog");
    await expect(bid.getByLabel("出价积分")).toHaveValue("50");
    await bid.getByRole("button", { name: "+1 步长", exact: true }).click();
    await expect(bid.getByLabel("出价积分")).toHaveValue("60");
    await expect(bid.getByText("30 分", { exact: true })).toBeVisible();
    await expect(bid.getByText("110 分", { exact: true })).toBeVisible();
    await fits(page, width);
    await bid.getByRole("button", { name: "确认出价" }).click();
    await expect(page.getByText(/本次新增冻结 30 分/)).toBeVisible();
    await expect(page.getByText(/已触发延时 \+30 秒/)).toBeVisible();
    await fits(page, width);

    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await expect(assets.getByText("110", { exact: true })).toBeVisible();
    await expect(assets.getByText("60", { exact: true })).toBeVisible();
  });
}

test("另一标签页退出登录后，已打开的竞拍详情会收回出价入口", async ({ page, context }) => {
  await mockMemberSession(context);
  await login(page);
  const other = await context.newPage();
  await other.goto("/auctions");
  await other.getByRole("link", { name: /秋季观展名额/ }).click();
  await expect(other.getByRole("button", { name: "我要出价" })).toBeVisible();

  await page.getByRole("button", { name: "退出登录", exact: true }).click();
  await page.getByRole("button", { name: "确认退出" }).click();

  await expect(other.getByRole("heading", { name: "登录", exact: true })).toBeVisible();
  await expect(other.getByRole("button", { name: "我要出价" })).toHaveCount(0);
  expect(new URL(other.url()).searchParams.get("redirect")).toMatch(/^\/auctions\//);
});
