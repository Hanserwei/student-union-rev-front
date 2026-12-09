import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { announcement, contentServer, faq, notice } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();

const secondId = "2d78f70a-428a-40ad-8fb9-ebacae1cbcab";

it("公告列表支持批量发布，提交版本列表且不附带 X-City-Code，完成后刷新列表与统计", async () => {
  const secondAnnouncement: components["schemas"]["AdminAnnouncementCard"] = {
    id: secondId,
    cityCode: "cd",
    title: "国庆值班公告",
    category: "OFFICIAL",
    pinned: false,
    pinOrder: 3,
    version: 5,
    publishStatus: "DRAFT",
  };
  let published = false;
  let statsReads = 0;
  let capturedBody: unknown;
  let capturedCityHeader: string | null = null;

  server.use(
    http.get("*/api/v1/admin/content/stats", () => {
      statsReads += 1;
      return HttpResponse.json({
        activeNotices: 1,
        draftAnnouncements: published ? 0 : 2,
        publishedAnnouncements: published ? 2 : 0,
        publishedEntertainments: 0,
        publishedFaqs: 0,
      });
    }),
    http.get("*/api/v1/admin/content/announcements", () =>
      HttpResponse.json({
        items: [
          { ...announcement, publishStatus: published ? "PUBLISHED" : "DRAFT" },
          { ...secondAnnouncement, publishStatus: published ? "PUBLISHED" : "DRAFT" },
        ],
        totalElements: 2,
      }),
    ),
    http.post("*/api/v1/admin/content/announcements/batch-publish", async ({ request }) => {
      capturedCityHeader = request.headers.get("X-City-Code");
      capturedBody = await request.json();
      published = true;
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: announcement.id, status: "SUCCEEDED", version: 4 },
          { id: secondId, status: "SUCCEEDED", version: 6 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/content/announcements?cityCode=cd");
  await screen.findByText("国庆值班公告");
  const initialStatsReads = statsReads;

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  expect(screen.getByText("已选 2 项")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "批量发布" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "确认批量发布公告" }));

  await waitFor(() =>
    expect(capturedBody).toEqual({
      cityCode: "cd",
      publishedAt: null,
      items: [
        { id: announcement.id, expectedVersion: 3 },
        { id: secondId, expectedVersion: 5 },
      ],
    }),
  );
  expect(capturedCityHeader).toBeNull();
  await waitFor(() => expect(statsReads).toBeGreaterThan(initialStatsReads));
  await waitFor(() => expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull());
});

it("FAQ 批量删除须填写操作理由，部分冲突时展示失败明细并刷新列表", async () => {
  const secondFaq: components["schemas"]["AdminFaq"] = {
    id: secondId,
    question: "如何找回密码？",
    answer: "联系管理员。",
    sortOrder: 2,
    version: 6,
    publishStatus: "DRAFT",
  };
  let items: components["schemas"]["AdminFaq"][] = [faq, secondFaq];
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/content/faqs", () =>
      HttpResponse.json({ items, totalElements: items.length }),
    ),
    http.post("*/api/v1/admin/content/faqs/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      items = [secondFaq];
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: faq.id, status: "SUCCEEDED", version: 4 },
          {
            id: secondId,
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "该 FAQ 已被其他管理员修改",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/content/faqs");
  await screen.findByText("如何找回密码？");

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));

  const reasonDialog = within(await screen.findByRole("dialog"));
  // 未填理由前确认按钮必须禁用。
  expect(reasonDialog.getByRole("button", { name: "确认批量删除FAQ" })).toHaveProperty(
    "disabled",
    true,
  );

  fireEvent.change(reasonDialog.getByLabelText("操作理由"), {
    target: { value: "清理重复问答" },
  });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除FAQ" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "清理重复问答",
      items: [
        { id: faq.id, expectedVersion: 3 },
        { id: secondId, expectedVersion: 6 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除FAQ结果")).toBeDefined();
  expect(resultDialog.getByText("如何找回密码？")).toBeDefined();
  expect(resultDialog.getByText("冲突")).toBeDefined();
  expect(resultDialog.getByText("该 FAQ 已被其他管理员修改")).toBeDefined();
  await waitFor(() => expect(screen.queryByText(faq.question)).toBeNull());
});

it("通知条列表支持批量停用并向 batch-status 提交 enabled=false", async () => {
  let statusBody: unknown;
  server.use(
    http.post("*/api/v1/admin/content/notices/batch-status", async ({ request }) => {
      statusBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: notice.id, status: "SUCCEEDED", version: 3 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/content/notices");
  await screen.findByText(notice.title);

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量停用" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "确认批量停用通知条" }));

  await waitFor(() =>
    expect(statusBody).toEqual({
      cityCode: null,
      enabled: false,
      items: [{ id: notice.id, expectedVersion: 2 }],
    }),
  );
});
