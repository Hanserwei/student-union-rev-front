import { once } from "node:events";
import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import type { components } from "../packages/api-client/src";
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

test("管理员在任务中心下载浏览器原生 CSV 附件后仍停留在任务页", async ({ page, baseURL }) => {
  const id = "11111111-2222-4333-8444-555555555555";
  const job = {
    id,
    direction: "EXPORT",
    dataset: "users",
    format: "CSV",
    status: "SUCCEEDED",
    processedRows: 1,
    failedRows: 0,
    fileSizeBytes: 14,
    resultAvailable: true,
    errorsAvailable: false,
    version: 2,
  } satisfies components["schemas"]["TransferJobView"];
  const path = "/api/v1/admin/data-transfer/jobs";
  const resultPath = `${path}/${id}/result`;
  // Chromium 的原生下载由浏览器进程直接向源站取文件，需要一个真实的同源 HTTP 响应。
  const files = createServer((request, response) => {
    if (request.url !== resultPath) {
      response.writeHead(404).end();
      return;
    }
    response
      .writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="users.csv"',
        "Cache-Control": "no-store",
      })
      .end("userId\nsample\n");
  });
  files.listen(0, "127.0.0.1");
  try {
    await once(files, "listening");
    const address = files.address();
    if (!address || typeof address === "string" || !baseURL)
      throw new Error("控制台测试服务未就绪");
    const origin = `http://127.0.0.1:${address.port}`;
    await page.route(
      (url) => url.origin === origin && !url.pathname.startsWith("/api/"),
      (route) => {
        const { pathname, search } = new URL(route.request().url());
        return route.continue({ url: new URL(pathname + search, baseURL).href });
      },
    );
    await page.route("**/api/v1/me", (route) =>
      route.fulfill({ json: { username: "operator", roles: ["ADMIN"], favoriteCount: 0 } }),
    );
    await page.route(`**${path}?*`, (route) =>
      route.fulfill({ json: { items: [job], totalElements: 1 } }),
    );
    await page.route(`**${path}/${id}`, (route) => route.fulfill({ json: job }));
    await page.goto(`${origin}/admin/ops/transfers`);

    const received = page.waitForEvent("download");
    await page.getByRole("button", { name: "下载结果" }).click();
    const download = await received;
    expect(download.url()).toBe(origin + resultPath);
    expect(download.suggestedFilename()).toBe("users.csv");
    expect(await download.failure()).toBeNull();
    await expect(page.getByRole("heading", { name: "导入导出任务中心" })).toBeVisible();
  } finally {
    await files[Symbol.asyncDispose]();
  }
});

test("管理员从车库批量导入 JSON 清单时先预检，并在任务列表核对通过行数", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await consoleSession(context);
  const path = "/api/v1/admin/data-transfer/jobs";
  const job = {
    id: "49ad3481-8a32-4a34-a1d2-6eb7c13a8ff1",
    direction: "IMPORT",
    dataset: "catalog-bundle",
    format: "JSON",
    status: "SUCCEEDED",
    params: { options: { dryRun: "true" } },
    processedRows: 3,
    failedRows: 1,
    fileSizeBytes: 120,
    resultAvailable: false,
    errorsAvailable: true,
    version: 2,
  } satisfies components["schemas"]["TransferJobView"];
  await page.route(`**${path}**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    expect(request.headers()["x-city-code"]).toBeUndefined();
    if (url.pathname === path) return route.fulfill({ json: { items: [job], totalElements: 1 } });
    if (url.pathname === `${path}/${job.id}`) return route.fulfill({ json: job });
    expect(url.pathname).toBe(`${path}/imports/catalog-bundle`);
    expect(request.method()).toBe("POST");
    expect(request.headers()["x-xsrf-token"]).toBe("console-session");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      mediaPolicy: "COVER_PUBLIC_REST_MEMBER",
      autoCreateDictionaries: "true",
      dryRun: "true",
    });
    expect(request.postDataBuffer()?.toString()).toContain('name="file"; filename="manifest.json"');
    return route.fulfill({
      status: 202,
      json: { ...job, status: "PENDING", processedRows: 0, failedRows: 0, errorsAvailable: false },
    });
  });
  await page.goto("/login");
  await page.getByLabel("用户名").fill("operator");
  await page.getByLabel("密码").fill("test-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await page
    .getByRole("navigation", { name: "工作台", exact: true })
    .getByRole("link", { name: "车库档案", exact: true })
    .click();

  await page.getByRole("button", { name: "批量导入" }).click();
  const drawer = page.getByRole("dialog", { name: "导入导出任务中心" });
  await expect(drawer.getByRole("switch", { name: /仅预检/ })).toBeChecked();
  await expect(drawer.getByText("使用 manifest.json 中的 cityCode")).toBeVisible();
  await drawer.getByLabel("导入文件", { exact: true }).setInputFiles({
    name: "manifest.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, cityCode: "cd", listings: [] })),
  });
  await expect(drawer.getByRole("button", { name: "发起导入预检" })).toBeInViewport({ ratio: 1 });
  await drawer.getByRole("button", { name: "发起导入预检" }).click();

  await expect(drawer.getByText("通过预检")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "下载错误明细 Excel" })).toBeVisible();
  await expect(drawer.getByText("通过预检")).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await drawer.getByText("通过预检").scrollIntoViewIfNeeded();
  expect(
    await drawer.getByRole("form").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await drawer.getByRole("tab", { name: "任务列表" }).click();
  await expect(drawer.getByText("JSON 清单")).toBeVisible();
  await expect(drawer.getByText("预检通过 2", { exact: true })).toBeVisible();
  await expect(drawer.getByText(/最近预检任务.*已完成/)).toBeVisible();
});
