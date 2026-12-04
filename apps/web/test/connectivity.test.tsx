import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const server = setupServer(
  http.get("*/api/v1/public/ping", ({ request }) => {
    const city = request.headers.get("X-City-Code") ?? "domain";
    return HttpResponse.json(
      {
        cityCode: city,
        service: "Student Union API",
      } satisfies components["schemas"]["PingResponse"],
      {
        headers: { "X-Request-Id": `ping-${city}` },
      },
    );
  }),
  http.get("*/api/v1/public/regions", ({ request }) => {
    const city = request.headers.get("X-City-Code") ?? "cd";
    return HttpResponse.json({
      currentCity: { cityCode: city },
      cities: [{ cityCode: "cq", name: "重庆", current: city === "cq" }],
    } satisfies components["schemas"]["RegionPanel"]);
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it("打开首页时应展示域名上下文的请求标识", async () => {
  await renderRoute("/");

  expect(await screen.findByText("ping-domain")).toBeDefined();
});

it("选择城市后应展示带该城市请求头的新探针结果", async () => {
  await renderRoute("/");
  await screen.findByRole("option", { name: "重庆" });

  fireEvent.change(screen.getByRole("combobox", { name: "城市上下文" }), {
    target: { value: "cq" },
  });

  expect(await screen.findByText("ping-cq")).toBeDefined();
});
