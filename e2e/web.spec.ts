import { expect, type Page, test } from "@playwright/test";

async function expectViewportFit(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}

test("从车库筛选、阅读档案并进入发现频道时应适配当前视口", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "web-mobile";
  const outOfScope: string[] = [];
  page.on("request", (req) => {
    const { pathname } = new URL(req.url());
    if (
      pathname.startsWith("/api/") &&
      ((!pathname.startsWith("/api/v1/public/") && pathname !== "/api/v1/me") ||
        req.method() !== "GET")
    )
      outOfScope.push(pathname);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "车库", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "底部导航" })).toHaveCount(mobile ? 1 : 0);
  await expectViewportFit(page);

  await page.getByRole("button", { name: /高级筛选/ }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: "应用筛选" })).toBeVisible();
  await expectViewportFit(page);
  await drawer.getByRole("button", { name: "应用筛选" }).click();

  await page
    .getByRole("link", { name: /CD-101/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/listings\/CD-101/);
  await expect(page.getByText(/会员登录后可查看实拍/)).toBeVisible();
  await expect(page.getByRole("navigation", { name: "底部导航" })).toHaveCount(0);
  await expectViewportFit(page);
  await page.getByRole("button", { name: "返回", exact: true }).click();
  const nav = page.getByRole("navigation", { name: mobile ? "底部导航" : "主导航" });
  await nav.getByRole("link", { name: "发现" }).click();
  await expect(page.getByRole("heading", { name: "发现", exact: true })).toBeVisible();
  await expectViewportFit(page);
  await nav.getByRole("link", { name: "专区" }).click();
  await expect(page.getByRole("heading", { name: "专区", exact: true })).toBeVisible();
  await nav.getByRole("link", { name: "我的" }).click();
  await expect(page.getByRole("link", { name: "登录", exact: true })).toBeVisible();
  expect(outOfScope).toEqual([]);
});

test("切换暗色后重新打开应保留偏好且无横向溢出", async ({ page }, testInfo) => {
  if (testInfo.project.name === "web-mobile")
    await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "切换为暗色" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("link", { name: /CD-101/ }).first()).toBeVisible();
  await expectViewportFit(page);
});
