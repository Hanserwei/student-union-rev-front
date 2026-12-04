import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
const activity = {
  id: "785075f3-d753-4f4f-a1e9-b46ad805c4e8",
  title: "社区冬日活动",
  summary: "本周会员可参加冬日活动",
  coverUrl: null,
  startsAt: "2026-12-01T00:00:00Z",
  endsAt: "2026-12-15T08:59:00Z",
} satisfies components["schemas"]["ActivityCard"];

it("活动列表翻页后保留页码并展示活动摘要、有效期与详情链接", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/activities", ({ request }) =>
      HttpResponse.json({
        items: [
          new URL(request.url).searchParams.get("page") === "1"
            ? activity
            : { ...activity, title: "上一场活动" },
        ],
        totalElements: 2,
      } satisfies components["schemas"]["PageResultActivityCard"]),
    ),
  );
  const router = await renderRoute("/me/activities?size=1");

  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));

  const link = await screen.findByRole("link", { name: activity.title });
  expect(link.getAttribute("href")).toBe(`/me/activities/${activity.id}`);
  expect(router.state.location.search).toEqual({ page: 1, size: 1 });
  expect(screen.getByText(activity.summary)).toBeDefined();
  expect(
    screen.getByText(formatLocal(activity.startsAt, undefined, "yyyy-MM-dd HH:mm")),
  ).toBeDefined();
  expect(
    screen.getByText(formatLocal(activity.endsAt, undefined, "yyyy-MM-dd HH:mm")),
  ).toBeDefined();
});

it("活动详情使用受控 Markdown 渲染活动正文与报名链接", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/activities/:id", () =>
      HttpResponse.json({
        ...activity,
        body: "## 参与方式\n\n[活动报名](https://example.com/join)",
      } satisfies components["schemas"]["ActivityDetail"]),
    ),
  );

  await renderRoute(`/me/activities/${activity.id}`);

  expect(await screen.findByRole("heading", { name: "参与方式" })).toBeDefined();
  expect(screen.getByRole("link", { name: "活动报名" }).getAttribute("rel")).toContain("noopener");
});

it("服务端返回 404 时提供活动已下架或过期说明和返回列表入口", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/activities/:id", () => HttpResponse.json({}, { status: 404 })),
  );

  await renderRoute(`/me/activities/${activity.id}`);

  expect(await screen.findByText("活动不在有效期内或已下架")).toBeDefined();
  expect(screen.getByRole("link", { name: "返回活动列表" }).getAttribute("href")).toBe(
    "/me/activities",
  );
});
