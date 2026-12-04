import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const suggestions: { keyword: string; receivedAt: number }[] = [];
const received: URL[] = [];
const server = setupServer(
  http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })),
  http.get("*/api/v1/public/listings/suggest", ({ request }) => {
    suggestions.push({
      keyword: new URL(request.url).searchParams.get("q") ?? "",
      receivedAt: performance.now(),
    });
    return HttpResponse.json([
      { displayCode: "CD-099", stageName: "其他候选" },
      { displayCode: "CD-101", stageName: "精确候选" },
    ] satisfies components["schemas"]["ListingSuggestion"][]);
  }),
  http.get("*/api/v1/public/listings/search", ({ request }) => {
    const url = new URL(request.url);
    received.push(url);
    return HttpResponse.json({
      keyword: url.searchParams.get("q") ?? "",
      results: {
        totalElements: 21,
        items: [{ displayCode: "CD-101", stageName: "月月", verifiedBadge: true }],
      },
    } satisfies components["schemas"]["ListingSearchResponse"]);
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  suggestions.length = 0;
  received.length = 0;
  localStorage.clear();
});
afterAll(() => server.close());

it("连续输入时应在停顿后仅查询最后的关键词并将精确编号排在首位", async () => {
  await renderRoute("/search");
  const input = await screen.findByRole("searchbox", { name: "搜索档案" });
  expect(document.activeElement).toBe(input);

  fireEvent.change(input, { target: { value: "  CD-" } });
  const lastInputAt = performance.now();
  fireEvent.change(input, { target: { value: "  cd-101 " } });

  const candidates = within(await screen.findByRole("region", { name: "搜索建议" })).getAllByRole(
    "link",
  );
  expect(suggestions.map((request) => request.keyword)).toEqual(["cd-101"]);
  expect((suggestions[0]?.receivedAt ?? 0) - lastInputAt).toBeGreaterThanOrEqual(249);
  expect(candidates[0]?.getAttribute("href")).toBe("/listings/CD-101");
});

it("含八十个增补平面字符的搜索词应能提交，超长输入应在本地提示", async () => {
  await renderRoute("/search");
  const input = await screen.findByRole("searchbox", { name: "搜索档案" });
  const keyword = "𠮷".repeat(80);

  fireEvent.change(input, { target: { value: `${keyword}𠮷` } });
  fireEvent.click(screen.getByRole("button", { name: "搜索" }));

  expect(await screen.findByText("搜索词最多 80 个字符")).toBeDefined();
  expect(received).toHaveLength(0);

  fireEvent.change(input, { target: { value: keyword } });
  fireEvent.click(screen.getByRole("button", { name: "搜索" }));
  await waitFor(() => expect(received.at(-1)?.searchParams.get("q")).toBe(keyword));
});

it("提交搜索后历史胶囊应跨页面恢复并允许清空", async () => {
  await renderRoute("/search");
  fireEvent.change(await screen.findByRole("searchbox"), { target: { value: " 青羊 " } });
  fireEvent.click(screen.getByRole("button", { name: "搜索" }));
  await screen.findByRole("region", { name: "搜索结果" });
  cleanup();

  await renderRoute("/search");

  const history = within(await screen.findByRole("region", { name: "搜索历史" }));
  expect(history.getByRole("button", { name: "青羊" })).toBeDefined();
  fireEvent.click(history.getByRole("button", { name: "清空历史" }));
  expect(screen.queryByRole("region", { name: "搜索历史" })).toBeNull();
});

it("翻到下一页时应保持搜索词并同步请求中的页码", async () => {
  const router = await renderRoute("/search?q=月月");
  expect(await screen.findByText("共 21 条")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "下一页" }));

  await waitFor(() => expect(received.at(-1)?.searchParams.get("page")).toBe("1"));
  expect(router.state.location.search).toMatchObject({ q: "月月", page: 1 });
});

it("分享链接中带前导零的编号应原样回填并提交请求", async () => {
  await renderRoute("/search?q=00101");

  expect((await screen.findByRole<HTMLInputElement>("searchbox")).value).toBe("00101");
  await waitFor(() => expect(received.at(-1)?.searchParams.get("q")).toBe("00101"));
});
