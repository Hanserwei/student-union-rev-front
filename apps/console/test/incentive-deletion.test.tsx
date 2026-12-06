import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { activity, conflict, incentiveServer, task } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();

it("限时活动列表对已发布活动禁用删除，编辑页归档活动删除后跳回活动列表", async () => {
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/incentives/activities", () =>
      HttpResponse.json({
        items: [{ ...activity, publishStatus: "PUBLISHED", version: 4 }],
        totalElements: 1,
      }),
    ),
    http.get(`*/api/v1/admin/incentives/activities/${activity.id}`, () =>
      HttpResponse.json({ ...activity, publishStatus: "ARCHIVED", version: 5 }),
    ),
    http.delete(`*/api/v1/admin/incentives/activities/${activity.id}`, async ({ request }) => {
      deletedBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/incentives/activities");
  await expectRowActionDisabled("删除活动", activity.title);

  const router = await renderRoute(`/admin/incentives/activities/${activity.id}`);
  fireEvent.click(await screen.findByRole("button", { name: "删除活动" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "活动已归档清理" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除活动" }));

  await waitFor(() =>
    expect(deletedBody).toEqual({ expectedVersion: 5, reason: "活动已归档清理" }),
  );
  await waitFor(() => expect(router.state.location.pathname).toBe("/admin/incentives/activities"));
});

it("任务规则启用或已领取时禁用删除，停用且零领取任务支持删除并处理 409 进度冲突", async () => {
  const deletableTask: components["schemas"]["AdminTask"] = {
    ...task,
    id: "a45bb2e9-b495-4309-96a3-221830b4cf70",
    code: "UNUSED_TASK",
    title: "草稿任务",
    enabled: false,
    claimedCount: 0,
    version: 2,
  };
  let tasks: components["schemas"]["AdminTask"][] = [task, deletableTask];
  let attempts = 0;
  server.use(
    http.get("*/api/v1/admin/incentives/tasks", () => HttpResponse.json(tasks)),
    http.delete(`*/api/v1/admin/incentives/tasks/${deletableTask.id}`, async ({ request }) => {
      attempts += 1;
      const body = (await request.json()) as components["schemas"]["VersionedReasonRequest"];
      if (attempts === 1) return conflict("已有会员产生任务进度，无法删除");
      expect(body).toEqual({ expectedVersion: 2, reason: "测试规则移除" });
      tasks = tasks.filter((t) => t.id !== deletableTask.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/incentives/tasks");
  await expectRowActionDisabled("删除任务", task.title);

  await chooseRowAction("删除任务", deletableTask.title);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "测试规则移除" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除任务" }));
  expect(await screen.findByText("已有会员产生任务进度，无法删除")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  await chooseRowAction("删除任务", deletableTask.title);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "测试规则移除" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除任务" }));
  await waitFor(() => expect(screen.queryByText("草稿任务")).toBeNull());
});
