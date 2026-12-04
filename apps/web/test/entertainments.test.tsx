import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
const id = "b92e1c43-791c-4990-987b-f99b517349d7";

it("选择后端提供的娱乐分类时将筛选写入 URL 并刷新精选和文章列表", async () => {
  server.use(
    http.get("*/api/v1/public/entertainments", ({ request }) => {
      const category = new URL(request.url).searchParams.get("category");
      return HttpResponse.json({
        categories: ["PRIVATE_CINEMA"],
        featured: [
          { id: "0a90cd54-0816-4979-8411-67f710b27a01", title: "本周精选", featured: true },
        ],
        posts: {
          totalElements: 1,
          items: [
            {
              id,
              title: category === "PRIVATE_CINEMA" ? "影院专栏" : "全部频道文章",
              featured: false,
            },
          ],
        },
      } satisfies components["schemas"]["EntertainmentChannel"]);
    }),
  );
  const router = await renderRoute("/discover?tab=entertainments");
  await screen.findByText("全部频道文章");
  expect(screen.getByRole("heading", { name: "精选" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "私人影院" }));

  expect(await screen.findByRole("heading", { name: "影院专栏" })).toBeDefined();
  expect(router.state.location.search.category).toBe("PRIVATE_CINEMA");
  expect(screen.queryByRole("button", { name: "VPN" })).toBeNull();
});

it("娱乐详情展示正文、公开媒体入口与安全外链", async () => {
  server.use(
    http.get("*/api/v1/public/entertainments/:id", () =>
      HttpResponse.json({
        id,
        title: "本地影院",
        body: "**影院介绍**",
        featured: false,
        media: [{ url: "https://example.org/cinema.mp4", mediaType: "VIDEO" }],
        externalLinks: [{ label: "影院主页", url: "https://example.org/cinema" }],
      } satisfies components["schemas"]["EntertainmentDetail"]),
    ),
  );
  await renderRoute(`/entertainments/${id}`);

  expect(await screen.findByText("影院介绍")).toBeDefined();
  expect(screen.getByRole("button", { name: /全屏查看.*视频/ })).toBeDefined();
  expect(screen.getByRole("link", { name: "影院主页" }).getAttribute("href")).toBe(
    "https://example.org/cinema",
  );
});
