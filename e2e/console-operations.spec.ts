import { expect, test } from "@playwright/test";
import { pickAntdSelectOption } from "./fixtures/antd-select";
import { consoleContentFixtures } from "./fixtures/console-content";
import { consoleOperations } from "./fixtures/console-operations";
import { consoleSession } from "./fixtures/console-session";

test("管理员从总览完成幂等调账，核对竞拍持仓并按条件定位失败任务与事件", async ({
  page,
  context,
}) => {
  await consoleSession(context);
  await consoleContentFixtures(context);
  await consoleOperations(context);
  await page.goto("/");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  const main = page.getByRole("main");
  await expect(main.getByRole("region")).toHaveCount(8);
  await main.getByRole("link", { name: "会员与邀请" }).click();
  await main.getByRole("link", { name: "刘云" }).click();
  await main.getByRole("link", { name: "查看双账本与人工调账" }).click();
  await main.getByRole("button", { name: "人工调账", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "人工调账" });
  await dialog.getByLabel("调账数额").fill("25");
  await dialog.getByLabel("操作理由").fill("核对活动发放记录");
  const key = (await dialog.getByLabel("幂等键").textContent()) ?? "";
  expect(key).toMatch(/^[\da-f-]{36}$/i);
  await dialog.getByRole("button", { name: "确认调账" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await page.setViewportSize({ width: 740, height: 850 });
  await expect(dialog.getByLabel("幂等键")).toHaveText(key);
  await expect(dialog.getByLabel("调账数额")).toHaveValue("25");
  await dialog.getByRole("button", { name: "重试调账" }).click();
  await expect(main.getByRole("status")).toContainText("变动前 40 → 变动后 65");
  await expect(main.getByRole("cell", { name: "已核对活动积分" })).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 850 });
  const nav = page.getByRole("navigation", { name: "工作台", exact: true });
  await nav.getByRole("link", { name: "竞拍场次" }).click();
  await main.getByRole("link", { name: "冬季工兵资格场" }).click();
  await expect(
    main.getByRole("tabpanel", { name: "竞价流水" }).getByRole("link", { name: "刘云" }),
  ).toBeVisible();
  await main.getByRole("tab", { name: "持仓担保状态" }).click();
  await expect(main.getByRole("cell", { name: /HELD/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: "竞拍场次" })).toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "私有凭证运维" }).click();
  await pickAntdSelectOption(page, main, "任务状态", "FAILED");
  await pickAntdSelectOption(page, main, "城市筛选", /成都/);
  await main.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(main.getByRole("cell", { name: "校验失败" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "私有凭证运维" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await nav.getByRole("link", { name: "事件投递运维" }).click();
  await pickAntdSelectOption(page, main, "投递状态", "FAILED");
  await main.getByLabel("事件类型").fill("SpeechSampled");
  await main.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(main.getByRole("cell", { name: "rankingListener" })).toBeVisible();
});
