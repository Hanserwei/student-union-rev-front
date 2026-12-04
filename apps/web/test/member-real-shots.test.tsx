import type { components } from "@student-union/api-client";
import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { detailPath, detailServer, listing } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

const server = detailServer();
const shotsPath = "*/api/v1/listings/CD-101/real-shots";
const member = http.get("*/api/v1/me", () =>
  HttpResponse.json({
    userId: "member",
    favoriteCount: 0,
  } satisfies components["schemas"]["MyAccount"]),
);
const prefix = "/api/v1/cities/cd/listings/CD-101/real-shots";

it("登录后按排序展示受鉴权图片和视频，只加载同源实拍地址", async () => {
  server.use(
    member,
    http.get(shotsPath, () =>
      HttpResponse.json([
        {
          sortOrder: 2,
          mediaType: "VIDEO",
          url: `${prefix}/2/original`,
          thumbnailUrl: `${prefix}/2/thumbnail`,
        },
        { sortOrder: 1, mediaType: "IMAGE", url: `${prefix}/1/original` },
        { sortOrder: 3, mediaType: "IMAGE", url: `https://remote.invalid${prefix}/3/original` },
      ] satisfies components["schemas"]["MemberRealShotResponse"][]),
    ),
  );

  await renderRoute("/listings/CD-101");

  const gallery = within(await screen.findByRole("region", { name: "会员实拍媒体画廊" }));
  expect(
    gallery
      .getAllByRole("button", { name: /全屏查看/ })
      .map((item) => item.getAttribute("aria-label")),
  ).toEqual(["全屏查看第 1 项图片", "全屏查看第 2 项视频"]);
  expect(gallery.getAllByAltText("").map((node) => node.getAttribute("src"))).toEqual([
    `${window.location.origin}${prefix}/1/original`,
    `${window.location.origin}${prefix}/2/thumbnail`,
  ]);
});

it("私有实拍列表返回 401 时恢复可回跳原档案的登录引导", async () => {
  server.use(
    member,
    http.get(shotsPath, () => new HttpResponse(null, { status: 401 })),
  );

  await renderRoute("/listings/CD-101");

  const link = await screen.findByRole("link", { name: /会员登录后可查看实拍/ });
  const url = new URL(link.getAttribute("href") ?? "", window.location.origin);
  expect([url.pathname, url.searchParams.get("redirect")]).toEqual(["/login", "/listings/CD-101"]);
});

it("实拍数量为零时不发私有查询且不出现锁态入口", async () => {
  let reads = 0;
  server.use(
    member,
    http.get(detailPath, () => HttpResponse.json({ ...listing, realShotCount: 0 })),
    http.get(shotsPath, () => {
      reads++;
      return HttpResponse.json([]);
    }),
  );

  await renderRoute("/listings/CD-101");

  await screen.findByRole("heading", { name: "江岸" });
  expect(screen.queryByText(/会员实拍/)).toBeNull();
  expect(reads).toBe(0);
});
