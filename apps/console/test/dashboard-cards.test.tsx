import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { dashboardServer, dashboardStats } from "./dashboard-fixture";
import { renderRoute } from "./render-route";

const { server, calls } = dashboardServer();
it("单卡失败时其余七张卡片可读，局部重试只重新请求失败卡片", async () => {
  server.use(
    http.get(
      "*/api/v1/admin/system/events/stats",
      () =>
        HttpResponse.json(
          { traceId: "events-trace" },
          { status: 503, headers: { "Content-Type": "application/problem+json" } },
        ),
      { once: true },
    ),
  );
  await renderRoute("/admin/dashboard");
  const main = within(screen.getByRole("main"));
  const failed = within(await main.findByRole("region", { name: "Modulith 事件健康" }));
  expect(await failed.findByRole("alert")).toBeDefined();
  await waitFor(() => expect(calls).toHaveLength(7));
  expect(main.getAllByRole("region")).toHaveLength(8);
  expect(main.getByText("2026-12-01")).toBeDefined();
  fireEvent.click(failed.getByRole("button", { name: "重试" }));
  expect(await failed.findByText("17")).toBeDefined();
  expect(calls.sort()).toEqual(Object.keys(dashboardStats).sort());
});
it("切换城市只更新支持分城的三张统计卡并保留城市深链", async () => {
  const router = await renderRoute("/admin/dashboard");
  await waitFor(() => expect(calls).toHaveLength(8));
  fireEvent.change(await screen.findByRole("combobox", { name: "城市筛选" }), {
    target: { value: "cd" },
  });
  await waitFor(() =>
    expect(calls.slice(8).sort()).toEqual([
      "content?cityCode=cd",
      "listings?cityCode=cd",
      "media?cityCode=cd",
    ]),
  );
  expect(router.state.location.search.cityCode).toBe("cd");
  expect(
    within(screen.getByRole("main")).getByRole("link", { name: "车库档案" }).getAttribute("href"),
  ).toContain("cityCode=cd");
});

it("事件统计仍在加载时可直接阅读地区统计", async () => {
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get("*/api/v1/admin/system/events/stats", async () => {
      await pending;
      return HttpResponse.json(dashboardStats["system/events"]);
    }),
  );
  try {
    await renderRoute("/admin/dashboard");
    const regions = within(await screen.findByRole("region", { name: "地区站点" }));
    expect(await regions.findByText("启用城市")).toBeDefined();
    expect(
      within(screen.getByRole("region", { name: "Modulith 事件健康" })).queryByText("近24小时完成"),
    ).toBeNull();
  } finally {
    release?.();
  }
  expect(await screen.findByText("近24小时完成")).toBeDefined();
});
