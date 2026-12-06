import type { Page, Route } from "@playwright/test";

/** 资料与身份测试在收到预热请求后同步测试 Cookie，确保随后的写请求能从浏览器读到它。 */
export async function fulfillIdentityPing(page: Page, route: Route, value: string): Promise<void> {
  await page
    .context()
    .addCookies([
      { name: "XSRF-TOKEN", value, url: new URL("/", route.request().url()).href, sameSite: "Lax" },
    ]);
  await route.fulfill({ json: {} });
}
