import { cleanup, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { dashboardStats } from "../../../e2e/fixtures/console-statistics";
import { useOnboarding } from "../src/features/onboarding";
import { renderRoute } from "./render-route";

const worker = setupWorker(
  http.get("*/api/v1/me", () =>
    HttpResponse.json({
      userId: "browser-admin",
      username: "browser-admin",
      roles: ["ADMIN"],
      favoriteCount: 0,
    }),
  ),
  http.get("*/api/v1/admin/regions/cities", () =>
    HttpResponse.json([{ code: "cd", name: "成都", enabled: true, sortOrder: 0, version: 0 }]),
  ),
  ...Object.entries(dashboardStats).map(([scope, stats]) =>
    http.get(`*/api/v1/admin/${scope}/stats`, () => HttpResponse.json(stats)),
  ),
);

function resetOnboarding(): void {
  window.localStorage.clear();
  useOnboarding.setState(useOnboarding.getInitialState(), true);
}

beforeAll(() => worker.start({ quiet: true }));

afterEach(async () => {
  cleanup();
  worker.resetHandlers();
  resetOnboarding();
  vi.restoreAllMocks();
  await page.viewport(1280, 800);
});

afterAll(() => worker.stop());

it("入门引导打开后键盘焦点在面板内循环，关闭后返回引导入口", async () => {
  await renderRoute("/admin/dashboard", { onboarding: "fresh" });
  const next = await screen.findByRole("button", { name: "下一步" });
  const close = screen.getByRole("button", { name: "关闭新手引导" });
  await expect.poll(() => document.activeElement === next).toBe(true);

  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(close);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).toBe(next);

  await userEvent.keyboard("{Escape}");
  await expect
    .poll(() => document.activeElement === screen.getByRole("button", { name: "新手引导" }))
    .toBe(true);
});

it("在桌面宽屏下可按真实布局高亮目标锚点，并支持 Escape 关闭与持久化", async () => {
  await page.viewport(1280, 800);
  resetOnboarding();

  await renderRoute("/admin/dashboard", { onboarding: "fresh" });

  expect(await screen.findByText("欢迎使用运营控制台")).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "下一步" }));
  expect(await screen.findByText("功能导航与空间切换")).toBeDefined();

  // 第 2 步指向真实渲染的侧栏，占位元素应具有大于 0 的非零宽度而非退化到 (0, 0)。
  await expect
    .poll(() => {
      const placeholder = document.querySelector<HTMLElement>(".ant-tour-target-placeholder");
      return placeholder?.getBoundingClientRect().width ?? 0;
    })
    .toBeGreaterThan(50);

  await userEvent.keyboard("{Escape}");
  await expect.poll(() => screen.queryByText("功能导航与空间切换")).toBeNull();
});

it("在窄屏视口下侧栏隐藏时自动切换至可见导航栏且不产生横向溢出", async () => {
  await page.viewport(375, 812);
  resetOnboarding();

  await renderRoute("/admin/dashboard", { onboarding: "fresh" });

  expect(await screen.findByText("欢迎使用运营控制台")).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "下一步" }));
  expect(await screen.findByText("功能导航与空间切换")).toBeDefined();

  expect(document.querySelector('[data-tour="console-sidebar"]')).toBeNull();
  expect(document.querySelector('[data-tour="console-mobile-nav"]')).not.toBeNull();
  await expect
    .poll(() => {
      const section = document.querySelector<HTMLElement>(".ant-tour-section");
      if (!section) return false;
      const rect = section.getBoundingClientRect();
      return rect.width > 0 && rect.left >= 0 && rect.right <= 375;
    })
    .toBe(true);

  await userEvent.click(screen.getByRole("button", { name: "关闭新手引导" }));
  await expect.poll(() => screen.queryByText("功能导航与空间切换")).toBeNull();
});
