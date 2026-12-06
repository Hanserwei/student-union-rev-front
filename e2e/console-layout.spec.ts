import { expect, test } from "@playwright/test";
import { consoleSession, listingId, reportId } from "./fixtures/console-session";

test.beforeEach(async ({ context, page }) => {
  await consoleSession(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
});

for (const [name, path] of [
  ["档案核验", `/review/listings/${listingId}`],
  ["报告审批", `/review/reports/${reportId}`],
] as const) {
  test(`${name}从分屏变为单列后应保留本次人工勾选`, async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 850 });
    await page.goto(`${path}?reviewCity=cq`);
    const divider = page.locator('[role="separator"][aria-orientation="vertical"]');
    await expect(divider).toHaveCount(1);
    const adult = page.getByRole("checkbox", { name: "已核验主体年满 18 周岁" });
    await adult.check();

    await page.setViewportSize({ width: 920, height: 850 });

    await expect(divider).toHaveCount(0);
    await expect(adult).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "已确认内容合法" })).not.toBeChecked();
  });
}

test("档案详情使用方向键和回车切换页签后可从历史返回", async ({ page }) => {
  await page.goto(`/admin/listings/${listingId}?cityCode=cq&tab=operations`);
  const operations = page.getByRole("tab", { name: "运营操作" });
  await operations.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/tab=media/);
  await expect(page.getByRole("tabpanel", { name: "会员实拍" })).toContainText("会员实拍管理");
  await page.goBack();
  await expect(operations).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "运营操作" })).toBeVisible();
});
