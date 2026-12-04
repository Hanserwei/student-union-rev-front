import { expect, test } from "@playwright/test";

test("切换到重庆后应展示后端为该城市签发的请求标识", async ({ page }) => {
  await page.goto("/");
  const city = page.getByRole("combobox", { name: "城市上下文" });
  const ping = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/v1/public/ping" &&
      response.request().headers()["x-city-code"] === "cq",
  );

  await city.selectOption("cq");
  const response = await ping;

  expect(response.status()).toBe(200);
  const requestId = await response.headerValue("x-request-id");
  if (!requestId) throw new Error("探针响应缺少 X-Request-Id");
  await expect(page.getByText(requestId, { exact: true })).toBeVisible();
});

test("重新打开指定城市的链接时应恢复该城市的探针", async ({ page }) => {
  await page.goto("/?city=cq");

  await expect(page.getByRole("combobox", { name: "城市上下文" })).toHaveValue("cq");
  await expect(page.getByRole("definition").filter({ hasText: "重庆站" })).toBeVisible();
});
