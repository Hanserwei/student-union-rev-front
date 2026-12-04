import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
const questions = [
  {
    id: "67e9ecc5-0e52-449f-997e-c5f885de1188",
    question: "怎样切换城市？",
    answer: "**点选城市胶囊**",
    category: "地区",
    sortOrder: 1,
  },
  {
    id: "fd701dca-3aa3-4eeb-866a-9a7070e3822d",
    question: "如何浏览专区？",
    category: "浏览",
    sortOrder: 2,
  },
] as const satisfies readonly components["schemas"]["FaqView"][];

it("检索关键词时同步更新问答 URL 并请求服务端匹配项", async () => {
  server.use(
    http.get("*/api/v1/public/faqs", ({ request }) => {
      const q = new URL(request.url).searchParams.get("q") ?? "";
      return HttpResponse.json(questions.filter((item) => item.question.includes(q)));
    }),
  );
  const router = await renderRoute("/discover?tab=faqs");
  await screen.findByText("怎样切换城市？");
  fireEvent.change(screen.getByRole("searchbox", { name: "搜索常见问答" }), {
    target: { value: "专区" },
  });

  await waitFor(() => expect(screen.queryByText("怎样切换城市？")).toBeNull());
  expect(await screen.findByText("如何浏览专区？")).toBeDefined();
  expect(router.state.location.search.q).toBe("专区");
});

it("点击问答分类胶囊应只保留对应分类的问题", async () => {
  server.use(http.get("*/api/v1/public/faqs", () => HttpResponse.json(questions)));
  await renderRoute("/discover?tab=faqs");
  fireEvent.click(await screen.findByRole("button", { name: "地区" }));

  await waitFor(() => expect(screen.queryByText("如何浏览专区？")).toBeNull());
  expect(screen.getByText("怎样切换城市？")).toBeDefined();
});

it("从分享锚点进入时展开对应问答并复制可独立打开的链接", async () => {
  server.use(http.get("*/api/v1/public/faqs", () => HttpResponse.json(questions)));
  const copied = vi.fn<(value: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: copied },
    configurable: true,
  });
  try {
    await renderRoute(`/discover?tab=faqs#faq-${questions[0].id}`);
    expect(await screen.findByText("点选城市胶囊")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "复制分享链接" }));

    await waitFor(() => expect(copied).toHaveBeenCalledOnce());
    const sharedUrl = new URL(copied.mock.calls[0]?.[0] ?? "");
    expect(sharedUrl.pathname).toBe("/discover");
    expect(sharedUrl.searchParams.get("tab")).toBe("faqs");
    expect(sharedUrl.hash).toBe(`#faq-${questions[0].id}`);
  } finally {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});

it("从纯数字关键词链接打开时保持搜索内容并向服务器查询同一关键词", async () => {
  server.use(
    http.get("*/api/v1/public/faqs", ({ request }) =>
      HttpResponse.json(new URL(request.url).searchParams.get("q") === "101" ? [questions[0]] : []),
    ),
  );
  await renderRoute("/discover?tab=faqs&q=101");

  expect(await screen.findByText("怎样切换城市？")).toBeDefined();
  expect(screen.getByRole("searchbox").getAttribute("value")).toBe("101");
});

it("没有填写分类的已发布问答可在未分类胶囊下阅读", async () => {
  server.use(
    http.get("*/api/v1/public/faqs", () =>
      HttpResponse.json([questions[0], { ...questions[1], category: "" }]),
    ),
  );
  await renderRoute("/discover?tab=faqs");
  fireEvent.click(await screen.findByRole("button", { name: "未分类" }));

  await waitFor(() => expect(screen.queryByText("怎样切换城市？")).toBeNull());
  expect(screen.getByText("如何浏览专区？")).toBeDefined();
});
