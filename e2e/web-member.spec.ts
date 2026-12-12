import { expect, type Page, test } from "@playwright/test";
import { mockMemberSession } from "./fixtures/member-session";

async function fit(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const dark of [false, true]) {
  test(`会员在${dark ? "375px 暗色" : "390px 亮色"}手机上登录、收藏、查看邀请并附凭证投稿`, async ({
    page,
  }) => {
    if (dark) await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
    const events = await mockMemberSession(page.context());
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", dark ? "dark" : "light");
    await page.getByRole("button", { name: "收藏 CD-101", exact: true }).click();
    await expect(page.getByRole("heading", { name: "登录" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "底部导航" })).toHaveCount(0);
    const username = page.getByLabel("用户名", { exact: true });
    await username.fill("member01");
    expect(await username.evaluate((el) => getComputedStyle(el).fontSize)).toBe("16px");
    await page.getByLabel("密码", { exact: true }).fill("TestMember2026");
    await fit(page);
    await page.getByRole("button", { name: "登录", exact: true }).click();
    await expect(page.getByRole("heading", { name: "车库", exact: true })).toBeVisible();
    expect(events).toEqual(["/public/ping", "/public/auth/login", "/public/ping"]);
    await page.getByRole("button", { name: "收藏 CD-101", exact: true }).click();
    await expect(page.getByRole("button", { name: "取消收藏 CD-101", exact: true })).toBeEnabled();
    await page
      .getByRole("navigation", { name: "底部导航" })
      .getByRole("link", { name: "我的" })
      .click();
    await page.getByRole("link", { name: /我的收藏.*1/ }).click();
    await expect(page.getByRole("link", { name: /CD-101/ })).toBeVisible();
    await fit(page);
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("link", { name: "我的邀请" }).click();
    await expect(page.getByText("37", { exact: true })).toBeVisible();
    await fit(page);
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("link", { name: /我的收藏/ }).click();
    await page.getByRole("link", { name: /CD-101/ }).click();
    const writeReport = page.getByRole("link", { name: "写体验报告" });
    await expect(writeReport).toBeVisible();
    await expect(page.getByText("年龄", { exact: true })).toHaveCount(0);
    await writeReport.click();
    await page
      .getByRole("textbox", { name: "体验正文" })
      .fill("本次到访的预约顺利，现场体验与事先介绍一致。");
    const age = page.getByRole("textbox", { name: "年龄段" });
    await expect(age).toHaveValue("");
    if (dark) {
      await page.getByRole("button", { name: "25–34", exact: true }).click();
      await expect(age).toHaveValue("25–34");
      await age.fill("   ");
    }
    await page
      .getByRole("group", { name: "性价比评分", exact: true })
      .getByRole("button", { name: /^4 分/ })
      .click();
    await page
      .getByRole("group", { name: "推荐度评分", exact: true })
      .getByRole("button", { name: /^5 分/ })
      .click();
    await page.getByLabel("添加凭证图片").setInputFiles({
      name: "凭证.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2z0AAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(page.getByText("已上传", { exact: true })).toBeVisible();
    await fit(page);
    await page.getByRole("button", { name: "提交报告", exact: true }).click();
    await expect(page.getByRole("heading", { name: "报告已提交" })).toBeVisible();
    await expect(page.getByText("1 张", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "查看我的报告" })).toBeVisible();
    await fit(page);
    expect(events).toEqual([
      "/public/ping",
      "/public/auth/login",
      "/public/ping",
      "/me/favorites/CD-101",
      "/public/media/review-evidences",
      "/public/listings/CD-101/reports",
    ]);
  });
}

test("一个标签页确认退出后，另一标签页的邀请数据应立即清除并回到登录", async ({
  page,
  context,
}) => {
  await mockMemberSession(context);
  await page.goto("/login");
  await page.getByLabel("用户名", { exact: true }).fill("member01");
  await page.getByLabel("密码", { exact: true }).fill("TestMember2026");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page.getByRole("heading", { name: "林同学" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/me/invites");
  await expect(other.getByText("苏**", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "退出登录", exact: true }).click();
  await page.getByRole("button", { name: "确认退出" }).click();

  await expect(other.getByRole("heading", { name: "登录", exact: true })).toBeVisible();
  await expect(other.getByText("苏**", { exact: true })).toHaveCount(0);
  expect(new URL(other.url()).searchParams.get("redirect")).toContain("/me/invites");
});
