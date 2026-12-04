import { cleanup, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const server = setupServer(
  http.get("*/api/v1/public/ping", () =>
    HttpResponse.json(
      { service: "Student Union API" },
      { headers: { "X-Request-Id": "ping-domain" } },
    ),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(cleanup);
afterAll(() => server.close());

it("打开隐藏的连接检测页时应能查看服务返回的请求标识", async () => {
  await renderRoute("/debug/connectivity");
  expect(await screen.findByText("ping-domain")).toBeDefined();
});
