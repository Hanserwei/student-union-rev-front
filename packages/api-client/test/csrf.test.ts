import { HttpResponse, http } from "msw/http";
import { describe, expect, it } from "vitest";
import { createWebClient, refreshCsrfToken } from "../src";
import { server } from "./server";

const favorite = "/api/v1/me/favorites/{displayCode}";
const params = { path: { displayCode: "demo" } };
const pingUrl = "*/api/v1/public/ping";
const favoriteUrl = "*/api/v1/me/favorites/demo";

describe("SPA CSRF", () => {
  it("已有 Cookie 时将解码后的值随带凭据的写请求发送", async () => {
    await cookieStore.set("XSRF-TOKEN", "server%2Btoken");
    let received: Request | undefined;
    server.use(
      http.put(favoriteUrl, ({ request }) => {
        received = request;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await createWebClient().fetch.PUT(favorite, {
      params,
      credentials: "omit",
      headers: { "X-XSRF-TOKEN": "outdated" },
    });

    expect(received?.headers.get("X-XSRF-TOKEN")).toBe("server+token");
    expect(received?.credentials).toBe("include");
  });

  it("多个客户端并发首次写入时共用一次 Cookie 预热", async () => {
    let pings = 0;
    const tokens: (string | null)[] = [];
    server.use(
      http.get(pingUrl, () => {
        pings++;
        return HttpResponse.json({}, { headers: { "Set-Cookie": "XSRF-TOKEN=first; Path=/" } });
      }),
      http.put(favoriteUrl, ({ request }) => {
        tokens.push(request.headers.get("X-XSRF-TOKEN"));
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await Promise.all([
      createWebClient().fetch.PUT(favorite, { params }),
      createWebClient().fetch.PUT(favorite, { params }),
    ]);

    expect(pings).toBe(1);
    expect(tokens).toEqual(["first", "first"]);
  });

  it("认证成功后在返回前刷新 Cookie，下一次写入直接使用新值", async () => {
    await cookieStore.set("XSRF-TOKEN", "before");
    const steps: (string | null)[] = [];
    const client = createWebClient();
    server.use(
      http.post("*/api/v1/public/auth/login", ({ request }) => {
        steps.push(request.headers.get("X-XSRF-TOKEN"));
        return HttpResponse.json(
          {},
          { headers: { "Set-Cookie": "XSRF-TOKEN=; Path=/; Max-Age=0" } },
        );
      }),
      http.get(pingUrl, () => {
        steps.push("ping");
        return HttpResponse.json({}, { headers: { "Set-Cookie": "XSRF-TOKEN=after; Path=/" } });
      }),
      http.put(favoriteUrl, ({ request }) => {
        steps.push(request.headers.get("X-XSRF-TOKEN"));
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await client.fetch.POST("/api/v1/public/auth/login", {
      body: { username: "demo", password: "test" },
    });
    steps.push("登录已返回");
    await client.fetch.PUT(favorite, { params });

    expect(steps).toEqual(["before", "ping", "登录已返回", "after"]);
  });

  it("预热后仍无 Cookie 时中止写入，之后可以重新预热", async () => {
    let writes = 0;
    const client = createWebClient();
    server.use(
      http.get(pingUrl, () => HttpResponse.json({})),
      http.put(favoriteUrl, () => {
        writes++;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(client.fetch.PUT(favorite, { params })).rejects.toThrow("缺少 XSRF-TOKEN");
    expect(writes).toBe(0);
    server.use(
      http.get(pingUrl, () => {
        return HttpResponse.json({}, { headers: { "Set-Cookie": "XSRF-TOKEN=recovered; Path=/" } });
      }),
    );
    await client.fetch.PUT(favorite, { params });

    expect(writes).toBe(1);
  });

  it("已有 Cookie 时显式轮换仍执行同源握手", async () => {
    await cookieStore.set("XSRF-TOKEN", "before");
    server.use(
      http.get(pingUrl, () => {
        return HttpResponse.json({}, { headers: { "Set-Cookie": "XSRF-TOKEN=explicit; Path=/" } });
      }),
    );

    await refreshCsrfToken();

    expect(document.cookie).toContain("XSRF-TOKEN=explicit");
  });
});
