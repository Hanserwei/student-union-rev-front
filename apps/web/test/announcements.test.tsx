import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
const post = {
  id: "6f7064f8-b3ae-4bf8-887a-22479a339aac",
  title: "档案更新",
  pinned: true,
  isNew: true,
  pinOrder: 0,
  publishedAt: "2026-12-01T12:00:00Z",
} satisfies components["schemas"]["AnnouncementCard"];

it("打开置顶新公告后可阅读正文并通过引用编号进入站内档案", async () => {
  server.use(
    http.get("*/api/v1/public/announcements", () =>
      HttpResponse.json({
        items: [post],
        totalElements: 1,
      } satisfies components["schemas"]["PageResultAnnouncementCard"]),
    ),
    http.get("*/api/v1/public/announcements/:id", () =>
      HttpResponse.json({
        ...post,
        body: "**本周新增**",
        referencedListingCodes: ["CD-101"],
        externalLinks: [
          { label: "官网", url: "https://example.org/report" },
          { label: "无效地址", url: "http://example.org" },
        ],
      } satisfies components["schemas"]["AnnouncementDetail"]),
    ),
  );
  await renderRoute("/discover");
  fireEvent.click(await screen.findByRole("link", { name: /置顶.*新发布.*档案更新/ }));

  expect(await screen.findByText("本周新增")).toBeDefined();
  expect(screen.getByRole("link", { name: "CD-101" }).getAttribute("href")).toMatch(
    /^\/listings\/CD-101(?:\?|$)/,
  );
  expect(screen.getByRole("link", { name: "官网" }).getAttribute("rel")).toContain("noopener");
  expect(screen.queryByText("无效地址")).toBeNull();
});
