import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();

it("专区不存在时显示下架说明并提供返回车库入口", async () => {
  server.use(
    http.get("*/api/v1/public/collections/obsolete", () => HttpResponse.json({}, { status: 404 })),
  );
  await renderRoute("/collections/obsolete");

  expect(await screen.findByText("内容不存在或已下架")).toBeDefined();
  expect(screen.getByRole("link", { name: "返回车库" })).toBeDefined();
});

it("公告服务异常时显示追踪编号和重试入口且隐藏诊断正文", async () => {
  server.use(
    http.get("*/api/v1/public/announcements", () =>
      HttpResponse.json(
        {
          traceId: "content-500",
          detail: "内部查询栈",
        },
        { status: 500, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/discover");
  expect(await screen.findByText("content-500")).toBeDefined();
  expect(screen.getByRole("button", { name: "复制追踪编号" })).toBeDefined();
  expect(screen.queryByText("内部查询栈")).toBeNull();

  server.use(
    http.get("*/api/v1/public/announcements", () =>
      HttpResponse.json({ items: [], totalElements: 0 }),
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "重试" }));
  expect(await screen.findByText("本页暂无公告")).toBeDefined();
});
