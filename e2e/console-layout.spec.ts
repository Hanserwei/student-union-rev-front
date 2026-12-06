import { expect, test } from "@playwright/test";
import type { components } from "../packages/api-client/src";
import { announcementId, consoleContentFixtures } from "./fixtures/console-content";
import { consoleSession, listingId, reportId } from "./fixtures/console-session";

test.beforeEach(async ({ context, page }) => {
  await consoleSession(context);
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
});

test.describe("窄屏标签字典", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("触屏上移当前分组后保留选中项并显示服务端确认的顺序", async ({ page, context }) => {
    const first = {
      id: "1aafd6f1-de70-4a50-99f6-3c40b8b9953d",
      code: "photo",
      name: "摄影",
      enabled: true,
      multiSelect: true,
      sortOrder: 0,
      version: 5,
      tags: [],
    } satisfies components["schemas"]["TagGroupAdminView"];
    const second = {
      ...first,
      id: "3aafd6f1-de70-4a50-99f6-3c40b8b9953d",
      code: "style",
      name: "风格",
      sortOrder: 1,
    };
    let groups = [first, second];
    await context.route("**/api/v1/admin/tag-groups", (route) => route.fulfill({ json: groups }));
    await context.route("**/api/v1/admin/tag-groups/order", (route) => {
      expect(route.request().postDataJSON()).toEqual({
        items: [
          { id: second.id, expectedVersion: 5, sortOrder: 0 },
          { id: first.id, expectedVersion: 5, sortOrder: 1 },
        ],
      });
      groups = [second, first].map((group, sortOrder) => ({ ...group, sortOrder, version: 6 }));
      return route.fulfill({ json: groups });
    });

    await page.goto(`/admin/tags?groupId=${second.id}`);
    await page.getByRole("button", { name: "上移当前标签组" }).tap();

    await expect(page.getByText("已调整标签组顺序")).toBeVisible();
    await expect(page.getByRole("heading", { name: "风格" })).toBeVisible();
    await expect(page.getByRole("button", { name: "上移当前标签组" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "下移当前标签组" })).toBeEnabled();
  });
});

test("切换行政区分栏时，高亮随所选城市移动", async ({ page }) => {
  await page.goto("/admin/regions");
  const chengdu = page.getByRole("cell", { name: "成都 cd", exact: true });
  const chongqing = page.getByRole("cell", { name: "重庆 cq", exact: true });
  const original = await chengdu.evaluate((cell) => getComputedStyle(cell).backgroundColor);
  const districtsButton = (name: string) =>
    page.getByRole("row", { name }).getByRole("button", { name: /管理行政区/ });

  await districtsButton("成都 cd").press("Enter");
  await expect
    .poll(() => chengdu.evaluate((cell) => getComputedStyle(cell).backgroundColor))
    .not.toBe(original);
  await districtsButton("重庆 cq").press("Enter");

  await expect(chengdu).toHaveCSS("background-color", original);
  await expect
    .poll(() => chongqing.evaluate((cell) => getComputedStyle(cell).backgroundColor))
    .not.toBe(original);
});

test("键盘打开封面选择器时进入面板，关闭后回到当前封面按钮", async ({ page, context }) => {
  await consoleContentFixtures(context);
  await page.goto(`/admin/content/announcements/${announcementId}`);
  const trigger = page.getByRole("button", { name: "封面地址", exact: true });
  const picker = page.getByRole("dialog", { name: "选择封面地址" });

  await trigger.press("Enter");
  await expect(picker).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(picker.getByRole("radiogroup", { name: "图片来源" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();

  await trigger.press("Enter");
  await picker.getByRole("radio", { name: "本地上传" }).press("ArrowRight");
  const link = picker.getByRole("textbox", { name: "封面地址图片链接" });
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await link.fill("https://cdn.example.org/cover.jpg");
  await link.press("Enter");

  const replace = page.getByRole("button", { name: "更换封面地址" });
  await expect(replace).toBeFocused();
  await replace.press("Enter");
  await picker.getByRole("button", { name: "取消" }).press("Enter");
  await expect(replace).toBeFocused();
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
