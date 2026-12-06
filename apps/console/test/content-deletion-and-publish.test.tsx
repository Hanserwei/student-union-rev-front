import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { announcement, contentServer, faq, id, notice } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();

it("内容列表对启用中通知条禁用删除，对草稿 FAQ 支持受控删除", async () => {
  let faqs: components["schemas"]["AdminFaq"][] = [faq];
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/content/faqs", () =>
      HttpResponse.json({ items: faqs, totalElements: faqs.length }),
    ),
    http.delete(`*/api/v1/admin/content/faqs/${faq.id}`, async ({ request }) => {
      deletedBody = await request.json();
      faqs = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/content/notices");
  await expectRowActionDisabled("删除", notice.title);

  await renderRoute("/admin/content/faqs");
  await chooseRowAction("删除", faq.question);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "过期问题清理" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除FAQ" }));

  await waitFor(() => expect(deletedBody).toEqual({ expectedVersion: 3, reason: "过期问题清理" }));
  await waitFor(() => expect(screen.queryByText(faq.question)).toBeNull());
});

it("公告编辑页在表单有未保存修改时应禁用发布按钮", async () => {
  await renderRoute(`/admin/content/announcements/${id}`);
  expect(await screen.findByRole("button", { name: "发布" })).toHaveProperty("disabled", false);

  fireEvent.change(screen.getByLabelText("标题"), { target: { value: "未保存标题" } });
  expect(screen.getByRole("button", { name: "发布" })).toHaveProperty("disabled", true);
});

it("将公告标题恢复为原值后应允许直接发布", async () => {
  await renderRoute(`/admin/content/announcements/${id}`);
  const title = await screen.findByLabelText("标题");
  fireEvent.change(title, { target: { value: "暂改的标题" } });
  fireEvent.change(title, { target: { value: announcement.title } });

  expect(screen.getByRole("button", { name: "发布" })).toHaveProperty("disabled", false);
});

it("公告编辑页支持直接发布与下架，下架后删除并跳回列表", async () => {
  let current: components["schemas"]["AdminAnnouncementDetail"] = { ...announcement };
  let publishBody: unknown;
  let deleteBody: unknown;
  server.use(
    http.get(`*/api/v1/admin/content/announcements/${id}`, () => HttpResponse.json(current)),
    http.post(`*/api/v1/admin/content/announcements/${id}/publish`, async ({ request }) => {
      publishBody = await request.json();
      current = { ...current, publishStatus: "PUBLISHED", version: 4 };
      return HttpResponse.json({ id, version: 4 });
    }),
    http.post(`*/api/v1/admin/content/announcements/${id}/unpublish`, async () => {
      current = { ...current, publishStatus: "UNPUBLISHED", version: 5 };
      return HttpResponse.json({ id, version: 5 });
    }),
    http.delete(`*/api/v1/admin/content/announcements/${id}`, async ({ request }) => {
      deleteBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const router = await renderRoute(`/admin/content/announcements/${id}`);
  fireEvent.click(await screen.findByRole("button", { name: "发布" }));
  fireEvent.click(await screen.findByRole("button", { name: "确认发布" }));
  await waitFor(() =>
    expect(publishBody).toEqual({ cityCode: "cd", expectedVersion: 3, publishedAt: null }),
  );

  // 已发布状态禁止删除，下架后可执行删除并导航回列表。
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "删除公告" })).toHaveProperty("disabled", true),
  );

  fireEvent.click(await screen.findByRole("button", { name: "下架" }));
  fireEvent.click(await screen.findByRole("button", { name: "确认下架" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "删除公告" })).toHaveProperty("disabled", false),
  );

  fireEvent.click(screen.getByRole("button", { name: "删除公告" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "测试公告撤除" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除公告" }));

  await waitFor(() => expect(deleteBody).toEqual({ expectedVersion: 5, reason: "测试公告撤除" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/admin/content/announcements"));
});
