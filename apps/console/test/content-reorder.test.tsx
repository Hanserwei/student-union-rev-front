import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { announcement, contentServer, faq, notice } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
const secondId = "2d78f70a-428a-40ad-8fb9-ebacae1cbcab";
const cityOnlyId = "3d78f70a-428a-40ad-8fb9-ebacae1cbcab";

it("通知条列表展示排序列并支持按全站作用域提交独立排序", async () => {
  let payload: unknown;
  const secondNotice = { ...notice, id: secondId, title: "节日公告栏", sortOrder: 1, version: 5 };
  server.use(
    http.get("*/api/v1/admin/content/notices", () =>
      HttpResponse.json({ items: [notice, secondNotice], totalElements: 2 }),
    ),
    http.patch("*/api/v1/admin/content/notices/order", async ({ request }) => {
      payload = await request.json();
      return HttpResponse.json([
        { id: secondId, version: 6 },
        { id: notice.id, version: 3 },
      ]);
    }),
  );

  await renderRoute("/admin/content/notices");
  expect(await screen.findByRole("columnheader", { name: "排序" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "调整排序" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(await dialog.findByRole("button", { name: "上移 节日公告栏" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      cityCode: null,
      items: [
        { id: secondId, expectedVersion: 5, sortOrder: 0 },
        { id: notice.id, expectedVersion: 2, sortOrder: 1 },
      ],
    }),
  );
});

it("问答按全站排序时自动过滤掉分城条目并提交 PATCH faqs/order", async () => {
  let payload: unknown;
  const globalSecond = {
    ...faq,
    id: secondId,
    cityCode: null,
    question: "如何联系客服？",
    sortOrder: 2,
    version: 4,
  };
  const cityFaq = {
    ...faq,
    id: cityOnlyId,
    cityCode: "cd",
    question: "成都专享问题",
    sortOrder: 0,
    version: 1,
  };
  server.use(
    http.get("*/api/v1/admin/content/faqs", () =>
      HttpResponse.json({
        items: [{ ...faq, cityCode: null }, globalSecond, cityFaq],
        totalElements: 3,
      }),
    ),
    http.patch("*/api/v1/admin/content/faqs/order", async ({ request }) => {
      payload = await request.json();
      return HttpResponse.json([]);
    }),
  );

  await renderRoute("/admin/content/faqs");
  expect(await screen.findByRole("columnheader", { name: "排序" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "调整排序" }));

  const dialog = within(await screen.findByRole("dialog"));
  expect(await dialog.findByText("如何联系客服？")).toBeDefined();
  expect(dialog.queryByText("成都专享问题")).toBeNull();

  fireEvent.click(dialog.getByRole("button", { name: "上移 如何联系客服？" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      cityCode: null,
      items: [
        { id: secondId, expectedVersion: 4, sortOrder: 0 },
        { id: faq.id, expectedVersion: 3, sortOrder: 1 },
      ],
    }),
  );
});

it("公告列表展示置顶序标签并通过独立弹窗调整置顶公告顺序", async () => {
  let payload: unknown;
  const pinnedOne = { ...announcement, pinned: true, pinOrder: 0, version: 3 };
  const pinnedTwo = {
    ...announcement,
    id: secondId,
    title: "秋季通知",
    pinned: true,
    pinOrder: 1,
    version: 8,
  };
  server.use(
    http.get("*/api/v1/admin/content/announcements", () =>
      HttpResponse.json({ items: [pinnedOne, pinnedTwo], totalElements: 2 }),
    ),
    http.patch("*/api/v1/admin/content/announcements/pin-order", async ({ request }) => {
      payload = await request.json();
      return HttpResponse.json([]);
    }),
  );

  await renderRoute("/admin/content/announcements?cityCode=cd");
  expect(await screen.findByText("置顶 #0")).toBeDefined();
  expect(screen.getByText("置顶 #1")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "调整置顶排序" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(await dialog.findByRole("button", { name: "上移 秋季通知" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      cityCode: "cd",
      items: [
        { id: secondId, expectedVersion: 8, sortOrder: 0 },
        { id: announcement.id, expectedVersion: 3, sortOrder: 1 },
      ],
    }),
  );
});

it("娱乐文章列表不展示独立排序入口", async () => {
  server.use(
    http.get("*/api/v1/admin/content/entertainments", () =>
      HttpResponse.json({ items: [], totalElements: 0 }),
    ),
  );

  await renderRoute("/admin/content/entertainments");
  await screen.findByRole("heading", { name: "娱乐文章管理" });
  expect(screen.queryByRole("button", { name: /调整.*排序/ })).toBeNull();
});
