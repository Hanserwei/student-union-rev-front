import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
const a = "7c2c7bb8-5ff1-4f69-a0da-727a90000751";
const b = "7c2c7bb8-5ff1-4f69-a0da-727a90000752";
const member = http.get("*/api/v1/me", () =>
  HttpResponse.json({
    userId: "member",
    favoriteCount: 1,
  } satisfies components["schemas"]["MyAccount"]),
);
const results = http.get("*/api/v1/public/listings/search", () =>
  HttpResponse.json({
    results: {
      items: [
        { id: a, stageName: "兰溪", displayCode: "CD-111", verifiedBadge: true },
        { id: b, stageName: "晴河", displayCode: "CD-112", verifiedBadge: false },
      ],
      totalElements: 2,
    },
  } satisfies components["schemas"]["ListingSearchResponse"]),
);

it("会员打开搜索结果时一次查询本页两个档案的收藏状态", async () => {
  const batches: string[][] = [];
  server.use(
    member,
    results,
    http.get("*/api/v1/me/favorites/status", ({ request }) => {
      batches.push(new URL(request.url).searchParams.getAll("listingIds"));
      return HttpResponse.json([a]);
    }),
  );

  await renderRoute("/search?q=江");

  expect(
    (await screen.findByRole("button", { name: "取消收藏 CD-111" })).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(screen.getByRole("button", { name: "收藏 CD-112" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
  expect(batches).toEqual([[a, b]]);
});

it("收藏写请求失败时先显示选中星标，再还原原状态并保留当前页", async () => {
  let release = (): void => {};
  const response = new Promise<void>((resolve) => {
    release = resolve;
  });
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom 没有 Cookie Store，模拟服务端下发的可读 CSRF Cookie。
  document.cookie = "XSRF-TOKEN=testing; Path=/";
  server.use(
    member,
    results,
    http.get("*/api/v1/me/favorites/status", () => HttpResponse.json([])),
    http.put("*/api/v1/me/favorites/CD-111", async () => {
      await response;
      return new HttpResponse(null, { status: 500 });
    }),
  );
  const router = await renderRoute("/search?q=江");
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: "收藏 CD-111" });
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);

  expect(
    (await screen.findByRole("button", { name: "取消收藏 CD-111" })).getAttribute("aria-pressed"),
  ).toBe("true");
  release();
  await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("false"));
  expect(router.state.location.pathname).toBe("/search");
});

it("游客点星标时保留原搜索条件并进入登录页", async () => {
  server.use(results);
  const router = await renderRoute("/search?q=江");
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: "收藏 CD-111" });
  await waitFor(() => expect(button.disabled).toBe(false));
  const original = router.state.location.href;
  fireEvent.click(button);

  await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  expect(router.state.location.search.redirect).toBe(original);
});
