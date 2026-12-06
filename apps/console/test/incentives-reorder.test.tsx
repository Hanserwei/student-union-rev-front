import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { activity, incentiveServer, task } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();
const secondId = "e45bb2e9-b495-4309-96a3-221830b4cf7f";

it("限时活动支持独立弹窗调整排序并提交 PATCH activities/order", async () => {
  let payload: unknown;
  const second = { ...activity, id: secondId, title: "秋季庆典", sortOrder: 5, version: 4 };
  server.use(
    http.get("*/api/v1/admin/incentives/activities", () =>
      HttpResponse.json({ items: [activity, second], totalElements: 2 }),
    ),
    http.patch("*/api/v1/admin/incentives/activities/order", async ({ request }) => {
      payload = await request.json();
      return HttpResponse.json([]);
    }),
  );

  await renderRoute("/admin/incentives/activities");
  fireEvent.click(await screen.findByRole("button", { name: "调整排序" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(await dialog.findByRole("button", { name: "上移 秋季庆典" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      items: [
        { id: secondId, expectedVersion: 4, sortOrder: 0 },
        { id: activity.id, expectedVersion: activity.version, sortOrder: 1 },
      ],
    }),
  );
});

it("任务规则表格展示排序列、支持独立排序且新建表单不含排序输入框", async () => {
  let payload: unknown;
  const secondTask = {
    ...task,
    id: secondId,
    code: "INVITE",
    title: "邀请好友",
    sortOrder: 1,
    version: 9,
  };
  server.use(
    http.get("*/api/v1/admin/incentives/tasks", () => HttpResponse.json([task, secondTask])),
    http.patch("*/api/v1/admin/incentives/tasks/order", async ({ request }) => {
      payload = await request.json();
      return HttpResponse.json([]);
    }),
  );

  await renderRoute("/admin/incentives/tasks");
  expect(await screen.findByRole("columnheader", { name: "排序" })).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "新建任务" }));
  const editorDialog = within(await screen.findByRole("dialog"));
  expect(editorDialog.queryByLabelText("排序")).toBeNull();
  fireEvent.click(editorDialog.getByRole("button", { name: "取消" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  fireEvent.click(screen.getByRole("button", { name: "调整排序" }));
  const reorderDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(reorderDialog.getByRole("button", { name: "上移 邀请好友" }));
  fireEvent.click(reorderDialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      items: [
        { id: secondId, expectedVersion: 9, sortOrder: 0 },
        { id: task.id, expectedVersion: task.version, sortOrder: 1 },
      ],
    }),
  );
});
