import { expect, type Page, test } from "@playwright/test";

const sdk = "https://telegram.org/js/telegram-widget.js?22";
const sample = {
  id: 7654321,
  first_name: "示例",
  last_name: "会员",
  username: "sample_member",
  photo_url: "https://example.org/avatar.png",
  auth_date: 1700000000,
  hash: "sample-signature",
};

async function accountApi(page: Page, authenticated: boolean): Promise<void> {
  await page.route("**/api/v1/public/regions", (route) =>
    route.fulfill({ json: { currentCity: { cityCode: "cd", name: "成都" }, cities: [] } }),
  );
  await page.route("**/api/v1/public/ping", (route) =>
    route.fulfill({
      json: {},
      headers: { "set-cookie": "XSRF-TOKEN=sample; Path=/; SameSite=Lax" },
    }),
  );
  await page.route("**/api/v1/me", (route) =>
    authenticated
      ? route.fulfill({
          json: {
            userId: "00000000-0000-4000-8000-000000000001",
            username: "new_member",
            telegram: { bound: false },
          },
        })
      : route.fulfill({ status: 401 }),
  );
}

test("新会员在安全页看到未绑定，点按授权后才向站点提交签名", async ({ page }) => {
  await accountApi(page, true);
  let body: unknown;
  await page.route("**/api/v1/me/telegram/bind", async (route) => {
    body = route.request().postDataJSON();
    expect(route.request().headers()["x-xsrf-token"]).toBe("sample");
    await page.route("**/api/v1/me", (me) =>
      me.fulfill({
        json: {
          userId: "00000000-0000-4000-8000-000000000001",
          username: "new_member",
          telegram: { bound: true, displayName: "示例会员" },
        },
      }),
    );
    await route.fulfill({ status: 204 });
  });
  await page.route(sdk, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.Telegram = { Login: { auth(options, done) {
      if (options.bot_id !== 123456 || options.request_access !== true) throw Error("配置不匹配");
      const popup = window.open("about:blank", "sample_telegram");
      if (!popup) return;
      popup.close();
      done(${JSON.stringify(sample)});
    } } };`,
    }),
  );

  await page.goto("/me/security");
  await expect(page.getByText("未绑定", { exact: true })).toBeVisible();
  await expect(page.getByText(/当前账号尚未绑定 Telegram/)).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  const bind = page.getByRole("button", { name: "绑定 Telegram 账号" });
  await expect(bind).toBeEnabled();
  expect((await bind.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(body).toBeUndefined();

  await bind.tap();

  await expect(page.getByText("已绑定", { exact: true })).toBeVisible();
  await expect(page.getByText("示例会员")).toBeVisible();
  expect(body).toEqual({ ...sample, id: String(sample.id), auth_date: String(sample.auth_date) });
});

test("内置浏览器未返回授权时提示允许弹窗，并能重新发起授权", async ({ page }) => {
  await accountApi(page, false);
  const submissions: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST") submissions.push(req.url());
  });
  await page.route(sdk, (route) => {
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.Telegram = { Login: { auth(options, done) {
        if (window.attemptedLogin) done(false);
        window.attemptedLogin = true;
      } } };`,
    });
  });
  await page.goto("/login");
  const login = page.getByRole("button", { name: "使用 Telegram 登录" });
  await login.tap();
  await expect(page.getByText(/请允许弹窗/)).toBeVisible();

  await page.getByRole("button", { name: "重新授权" }).tap();
  await login.tap();

  await expect(page.getByText("Telegram 授权未完成，可以重试。")).toBeVisible();
  expect(submissions).toEqual([]);
});

test("国内验证组件被网络阻断时保留注册表单并允许在原页重载", async ({ page }) => {
  await accountApi(page, false);
  await page.route("**/api/v1/public/auth/registration-challenge", (route) =>
    route.fulfill({
      json: { enabled: true, chinaEndpoint: true, siteKey: "sample", action: "register" },
    }),
  );
  let requests = 0;
  await page.route("https://challenges.cloudflare-cn.com/turnstile/v0/api.js?**", (route) => {
    requests++;
    return route.abort();
  });
  await page.goto("/register");
  await page.getByLabel("用户名", { exact: true }).fill("new_member");
  const retry = page.getByRole("button", { name: "重新加载人机验证" });
  await retry.tap();

  await expect(retry).toBeVisible();
  await expect(page.getByLabel("用户名", { exact: true })).toHaveValue("new_member");
  expect(requests).toBe(2);
});
