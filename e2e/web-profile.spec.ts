import { expect, type Page, test } from "@playwright/test";
import type { components } from "../packages/api-client/src";

const uploadPath = "/api/v1/public/avatars/9af40bd1-b34f-4114-8b8a-9ff400d2eede";
const telegramPhoto = "https://cdn5.telegram-cdn.org/file/profile-sample.jpg";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABAQAAAADcWUInAAAACklEQVQI12M4AAAAwgDB+NBPEwAAAABJRU5ErkJggg==",
  "base64",
);

async function installProfileApi(page: Page): Promise<void> {
  const account: components["schemas"]["MyAccount"] = {
    userId: "010b488e-d850-4d2c-a5a2-620169daf4a0",
    username: "river",
    displayName: "会员abc12345",
    roles: ["MEMBER"],
    favoriteCount: 0,
    avatarUrl: null,
    telegram: { bound: true, avatarUrl: telegramPhoto },
  };
  await page.route(telegramPhoto, (route) =>
    route.fulfill({ contentType: "image/png", body: png }),
  );
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() !== "GET") expect(request.headers()["x-xsrf-token"]).toBe("profile-test");
    if (path.endsWith("/public/ping")) {
      return route.fulfill({
        json: {},
        headers: { "set-cookie": "XSRF-TOKEN=profile-test; Path=/; SameSite=Lax" },
      });
    }
    if (path.endsWith("/public/regions"))
      return route.fulfill({ json: { currentCity: { cityCode: "cd", name: "成都" }, cities: [] } });
    if (path.endsWith("/me/incentives/summary"))
      return route.fulfill({ json: { availablePoints: 0, totalPoints: 0, reputationScore: 0 } });
    if (path.endsWith("/me")) return route.fulfill({ json: account });
    if (path === uploadPath) return route.fulfill({ contentType: "image/png", body: png });
    if (path.endsWith("/me/display-name") && request.method() === "PATCH") {
      expect(request.postDataJSON()).toEqual({ displayName: "河畔松风" });
      account.displayName = "河畔松风";
    } else if (path.endsWith("/me/avatar") && request.method() === "PUT") {
      const body = request.postDataBuffer();
      const form = await new Response(body && Uint8Array.from(body), {
        headers: { "content-type": request.headers()["content-type"] ?? "" },
      }).formData();
      // WebKit 的网络拦截记录保留文件头，文件字节由真实上传接口的集成测试校验。
      expect(form.get("file")).toMatchObject({ name: "avatar.png", type: "image/png" });
      account.avatarUrl = uploadPath;
    } else if (path.endsWith("/me/avatar/telegram") && request.method() === "POST") {
      account.avatarUrl = telegramPhoto;
    } else {
      throw new Error(`资料页出现未预期的请求 ${request.method()} ${path}`);
    }
    return route.fulfill({ status: 204 });
  });
}

test("修改公开昵称后，会员卡显示新标题和原登录用户名", async ({ page }) => {
  await installProfileApi(page);
  await page.goto("/me");
  await page.getByRole("link", { name: "编辑资料" }).click();
  const nickname = page.getByRole("textbox", { name: "公开昵称", exact: true });
  await expect(nickname).toHaveValue("会员abc12345");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await nickname.fill("河畔松风");
  await page.getByRole("button", { name: "保存昵称" }).click();
  await expect(page.getByText("公开昵称已更新。")).toBeVisible();

  await page.goto("/me");
  await expect(page.getByRole("heading", { name: "河畔松风" })).toBeVisible();
  await expect(page.getByText("@river", { exact: true })).toBeVisible();
});

test("上传头像后可换用绑定的 Telegram 头像，刷新后显示所选照片", async ({ page }) => {
  await installProfileApi(page);
  await page.goto("/me/profile");
  await page
    .getByLabel("选择头像文件")
    .setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: png });
  const avatar = page.getByRole("img", { name: "当前头像" });
  await expect(avatar).toHaveAttribute("src", uploadPath);

  await page.getByRole("button", { name: "同步 Telegram 头像" }).click();
  await expect(avatar).toHaveAttribute("src", telegramPhoto);
  await page.reload();

  await expect(avatar).toHaveAttribute("src", telegramPhoto);
  await expect(avatar).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
