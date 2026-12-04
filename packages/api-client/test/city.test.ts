import { HttpResponse, http } from "msw/http";
import { expect, it } from "vitest";
import { createAdminClient, createReviewClient, createWebClient } from "../src";
import { server } from "./server";

it("管理客户端只要发现大小写任意的城市头就中止请求", async () => {
  let sent = false;
  server.use(
    http.get("*/api/v1/admin/regions/stats", () => {
      sent = true;
      return HttpResponse.json({});
    }),
  );

  const request = createAdminClient().fetch.GET("/api/v1/admin/regions/stats", {
    headers: { "x-CITY-code": "cd" },
  });

  await expect(request).rejects.toThrow("管理端禁止发送 X-City-Code");
  expect(sent).toBe(false);
});

it("请求级中间件追加城市头时管理客户端也会在发送前拦截", async () => {
  const client = createAdminClient();

  const request = client.fetch.GET("/api/v1/admin/regions/stats", {
    middleware: [
      {
        onRequest({ request }) {
          request.headers.set("X-City-Code", "cd");
        },
      },
    ],
  });

  await expect(request).rejects.toThrow("管理端禁止发送 X-City-Code");
});

it("审核客户端在未选授权城市时不发送请求", async () => {
  const client = createReviewClient({ getCityCode: () => undefined });

  const request = client.fetch.GET("/api/v1/review/reports/stats", {
    headers: { "X-City-Code": "cd" },
  });

  await expect(request).rejects.toThrow("请先选择");
});

it("审核端只发送来自当前工作城市的请求头", async () => {
  let city: string | null = null;
  server.use(
    http.get("*/api/v1/review/reports/stats", ({ request }) => {
      city = request.headers.get("X-City-Code");
      return HttpResponse.json({});
    }),
  );

  await createReviewClient({ getCityCode: () => "cq" }).fetch.GET("/api/v1/review/reports/stats", {
    headers: { "X-City-Code": "cd" },
  });

  expect(city).toBe("cq");
});

it("C 端从域名映射切换到显式城市后只发送新城市", async () => {
  let selected: string | undefined;
  const cities: (string | null)[] = [];
  const client = createWebClient({ getCityCode: () => selected });
  server.use(
    http.get("*/api/v1/public/ping", ({ request }) => {
      cities.push(request.headers.get("X-City-Code"));
      return HttpResponse.json({});
    }),
  );

  await client.fetch.GET("/api/v1/public/ping");
  selected = "cq";
  await client.fetch.GET("/api/v1/public/ping");

  expect(cities).toEqual([null, "cq"]);
});

it.each([undefined, "cq"])(
  "读取授权城市清单时忽略预选城市 %s 并移除残留城市头",
  async (selected) => {
    let headers: Headers | undefined;
    server.use(
      http.get("*/api/v1/review/cities", ({ request }) => {
        headers = request.headers;
        return HttpResponse.json([]);
      }),
    );

    await createReviewClient({ getCityCode: () => selected }).fetch.GET("/api/v1/review/cities", {
      headers: { "X-City-Code": "cd" },
    });

    expect(headers?.has("X-City-Code")).toBe(false);
  },
);
