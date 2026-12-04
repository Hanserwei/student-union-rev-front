import type { components } from "@student-union/api-client";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { setCityCode } from "../src/lib/city";
import { renderRoute } from "./render-route";

const district = "10000000-0000-0000-0000-000000000001";
const received: { city: string | null; district: string | null }[] = [];
const server = setupServer(
  http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })),
  http.get("*/api/v1/public/regions", ({ request }) => {
    const city = request.headers.get("X-City-Code");
    return HttpResponse.json({
      currentCity: { cityCode: city ?? "cd", name: city ? "重庆" : "成都" },
      cities: [{ cityCode: "cq", name: "重庆", current: city === "cq" }],
    } satisfies components["schemas"]["RegionPanel"]);
  }),
  http.get("*/api/v1/public/listings", ({ request }) => {
    const city = request.headers.get("X-City-Code");
    received.push({ city, district: new URL(request.url).searchParams.get("districtId") });
    return HttpResponse.json({
      items: [
        {
          stageName: city ? "山城档案" : "蓉城档案",
          displayCode: city ? "CQ-101" : "CD-101",
          verifiedBadge: false,
        },
      ],
      totalElements: 1,
    } satisfies components["schemas"]["PageResultListingCardResponse"]);
  }),
  http.get("*/api/v1/public/listings/filters", () => HttpResponse.json({})),
  http.get("*/api/v1/public/regions/current/districts", ({ request }) =>
    HttpResponse.json(
      request.headers.get("X-City-Code") === "cq" ? [] : [{ id: district, name: "青羊区" }],
    ),
  ),
  ...["notices/active", "collections"].map((path) =>
    http.get(`*/api/v1/public/${path}`, () => HttpResponse.json([])),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  setCityCode(undefined);
  received.length = 0;
});
afterAll(() => server.close());

it("切换城市后清除旧行政区，并按城市保存各自的档案缓存", async () => {
  const router = await renderRoute(`/?districtId=${district}`);
  expect(await screen.findByText("蓉城档案")).toBeDefined();
  fireEvent.click(await screen.findByRole("button", { name: "切换城市，当前成都" }));
  fireEvent.click(await screen.findByRole("button", { name: "重庆" }));

  expect(await screen.findByText("山城档案")).toBeDefined();
  expect(router.state.location.search).not.toHaveProperty("districtId");
  expect(received).toContainEqual({ city: null, district });
  expect(received.filter((item) => item.city === "cq")).toEqual([{ city: "cq", district: null }]);
  expect(screen.queryByText("蓉城档案")).toBeNull();
  expect(localStorage.getItem("su.web.city")).toContain("cq");

  fireEvent.click(await screen.findByRole("button", { name: "切换城市，当前重庆" }));
  fireEvent.click(await screen.findByRole("button", { name: "跟随默认域名" }));
  expect(await screen.findByText("蓉城档案")).toBeDefined();
  expect(
    router.options.context.queryClient
      .getQueryCache()
      .findAll({ queryKey: ["public", "cq", "listings"] }),
  ).toHaveLength(1);
});

it("在我的页切换城市后返回历史车库时应在发出请求前移除旧行政区", async () => {
  const router = await renderRoute(`/?districtId=${district}`);
  await screen.findByText("蓉城档案");
  await act(() => router.navigate({ to: "/me" }));

  const settings = within(await screen.findByRole("region", { name: "浏览偏好与帮助" }));
  fireEvent.click(settings.getByRole("button", { name: "切换城市，当前成都" }));
  fireEvent.click(await screen.findByRole("button", { name: "重庆" }));
  await settings.findByRole("button", { name: "切换城市，当前重庆" });
  act(() => router.history.back());

  expect(await screen.findByText("山城档案")).toBeDefined();
  expect(router.state.location.search).not.toHaveProperty("districtId");
  expect(received.filter((item) => item.city === "cq")).toEqual([{ city: "cq", district: null }]);
});
