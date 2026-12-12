import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it } from "vitest";
import { useOnboarding } from "../src/features/onboarding";
import { dashboardServer } from "./dashboard-fixture";
import { renderRoute } from "./render-route";

const { server } = dashboardServer();

function resetOnboarding(): void {
  window.localStorage.clear();
  useOnboarding.setState(useOnboarding.getInitialState(), true);
}

beforeEach(() => {
  resetOnboarding();
});

afterEach(() => {
  cleanup();
  resetOnboarding();
});

it("管理员首次进入总览时自动弹出入门引导，完成后重新进入不再自动弹出", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "admin-1",
        username: "admin-one",
        roles: ["ADMIN"],
        favoriteCount: 0,
      }),
    ),
  );

  await renderRoute("/admin/dashboard", { onboarding: "fresh" });

  expect(await screen.findByText("欢迎使用运营控制台")).toBeDefined();
  expect(screen.getByText("1 / 5")).toBeDefined();

  for (const expectedTitle of [
    "功能导航与空间切换",
    "总览视图与城市筛选范围",
    "卡片直达与单卡控制",
    "随时重温与主题切换",
  ]) {
    fireEvent.click(screen.getByRole("button", { name: "下一步" }));
    expect(await screen.findByText(expectedTitle)).toBeDefined();
  }

  fireEvent.click(screen.getByRole("button", { name: "完成引导" }));
  await waitFor(() => expect(screen.queryByText("随时重温与主题切换")).toBeNull());

  cleanup();
  await renderRoute("/admin/dashboard", { onboarding: "fresh" });
  expect(await screen.findByRole("heading", { name: "工作台总览" })).toBeDefined();
  expect(screen.queryByText("欢迎使用运营控制台")).toBeNull();
});

it("纯审核员首次进入档案审核自动弹出审核引导，且顶部菜单不暴露管理员专题", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "reviewer-1",
        username: "rev-one",
        roles: ["REVIEWER"],
        favoriteCount: 0,
      }),
    ),
    http.get("*/api/v1/review/cities", () => HttpResponse.json([])),
  );

  await renderRoute("/review/listings", { onboarding: "fresh" });

  // 无授权城市时缺少 review-city-bar，仍应正常完成全部步骤而不崩溃。
  expect(await screen.findByText("欢迎进入审核工作台")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "下一步" }));
  expect(await screen.findByText("先选定工作城市上下文")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "跳过" }));
  await waitFor(() => expect(screen.queryByText("先选定工作城市上下文")).toBeNull());

  fireEvent.click(screen.getByRole("button", { name: "新手引导" }));
  expect(await screen.findByText("审核工作台指引")).toBeDefined();
  expect(screen.queryByText("冷启动建站指引")).toBeNull();
  expect(screen.queryByText("会员治理与调账风控")).toBeNull();
  expect(screen.queryByText("时间基准与高危运维提示")).toBeNull();
});

it("管理员在地区站点页可通过顶部新手引导按钮直接启动当前页专题指引", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "admin-2",
        username: "admin-two",
        roles: ["ADMIN"],
        favoriteCount: 0,
      }),
    ),
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])),
  );

  await renderRoute("/admin/regions", { onboarding: "completed" });
  expect(await screen.findByRole("heading", { name: "地区站点" })).toBeDefined();
  expect(screen.queryByText("冷启动建站标准依赖链")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "新手引导" }));
  fireEvent.click(await screen.findByText("开始当前页引导 · 冷启动建站指引"));

  expect(await screen.findByText("冷启动建站标准依赖链")).toBeDefined();
  expect(screen.getByText("1 / 4")).toBeDefined();
});

it("在审核详情页启动当前页审核指引不改动合规复选框，跨路由切换专题前先弹出确认", async () => {
  const listingId = "b70f9bf2-8190-4ae2-848e-6a9d26fd9d50";
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "admin-3",
        username: "admin-three",
        roles: ["ADMIN"],
        favoriteCount: 0,
      }),
    ),
    http.get("*/api/v1/review/cities", () => HttpResponse.json([{ cityCode: "cd", name: "成都" }])),
    http.get(`*/api/v1/review/listings/${listingId}`, () =>
      HttpResponse.json({
        id: listingId,
        displayCode: "CD-101",
        stageName: "核验样例",
        cityCode: "cd",
        complianceStatus: "PENDING",
        publishStatus: "DRAFT",
        version: 1,
        verifiedBadge: false,
      }),
    ),
  );

  const router = await renderRoute(`/review/listings/${listingId}/?reviewCity=cd`, {
    onboarding: "completed",
  });
  const contentBox = await screen.findByRole<HTMLInputElement>("checkbox", {
    name: "已确认内容合法",
  });
  expect(contentBox.checked).toBe(false);

  // 当前页直接启动「审核工作台指引」不应自动勾选任何合规确认项。
  fireEvent.click(screen.getByRole("button", { name: "新手引导" }));
  fireEvent.click(await screen.findByText("开始当前页引导 · 审核工作台指引"));
  expect(await screen.findByText("工作城市严格隔离")).toBeDefined();
  expect(contentBox.checked).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "关闭新手引导" }));

  // 人工勾选后尝试点击需跳转路由的「冷启动建站指引」，应弹出确认弹窗且取消后保留勾选。
  fireEvent.click(contentBox);
  expect(contentBox.checked).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "新手引导" }));
  fireEvent.click(await screen.findByText("冷启动建站指引"));

  const dialog = await screen.findByRole("dialog", { name: "离开当前页面并启动指引？" });
  expect(dialog).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "留在当前页" }));

  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "离开当前页面并启动指引？" })).toBeNull(),
  );
  expect(router.state.location.pathname).toBe(`/review/listings/${listingId}`);
  expect(contentBox.checked).toBe(true);
});

it("同一浏览器内管理员完成引导后切号登录纯审核员，仍会按账号独立触发审核入门引导", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "admin-switch",
        username: "admin-switch",
        roles: ["ADMIN"],
        favoriteCount: 0,
      }),
    ),
  );

  await renderRoute("/admin/dashboard", { onboarding: "fresh" });
  expect(await screen.findByText("欢迎使用运营控制台")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "关闭新手引导" }));
  await waitFor(() => expect(screen.queryByText("欢迎使用运营控制台")).toBeNull());

  cleanup();
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: "reviewer-switch",
        username: "reviewer-switch",
        roles: ["REVIEWER"],
        favoriteCount: 0,
      }),
    ),
    http.get("*/api/v1/review/cities", () => HttpResponse.json([])),
  );

  await renderRoute("/review/listings", { onboarding: "fresh" });
  expect(await screen.findByText("欢迎进入审核工作台")).toBeDefined();
});
