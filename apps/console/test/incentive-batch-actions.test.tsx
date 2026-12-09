import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction } from "./choose-option";
import { activity, id, incentiveServer, memberId, task } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();

const secondActivity: components["schemas"]["AdminActivity"] = {
  ...activity,
  id: "a8e7c9f0-13a9-4a1a-b9a1-334455667788",
  title: "秋日双倍积分",
  publishStatus: "PUBLISHED",
  sortOrder: 1,
  version: 9,
};

const secondTask: components["schemas"]["AdminTask"] = {
  ...task,
  id: "c1d2e3f4-5678-49ab-8cde-112233445566",
  code: "SIGN_IN",
  title: "连续签到",
  enabled: false,
  claimedCount: 0,
  sortOrder: 1,
  version: 3,
};

const secondMemberId = "96fefa12-bbec-4267-8995-d54987388b79";

it("限时活动支持批量发布、批量归档与批量删除（带理由与部分失败回执）", async () => {
  let publishBody: unknown;
  let archiveBody: unknown;
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/incentives/activities", () =>
      HttpResponse.json({ items: [activity, secondActivity], totalElements: 2 }),
    ),
    http.post("*/api/v1/admin/incentives/activities/batch-publish", async ({ request }) => {
      publishBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: activity.id ?? "", status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/incentives/activities/batch-archive", async ({ request }) => {
      archiveBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondActivity.id ?? "", status: "SUCCEEDED", version: 10 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/incentives/activities/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: activity.id ?? "", status: "SUCCEEDED", version: 5 },
          {
            id: secondActivity.id ?? "",
            status: "FAILED",
            errorCode: "BUSINESS_ERROR",
            detail: "已发布活动须先归档后再删除",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/incentives/activities");
  await screen.findByText("秋日双倍积分");

  // 批量发布
  fireEvent.click(screen.getAllByRole("checkbox")[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量发布" }));
  const publishDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(publishDialog.getByRole("button", { name: "确认批量发布活动" }));
  await waitFor(() =>
    expect(publishBody).toEqual({
      items: [{ id: activity.id, expectedVersion: activity.version }],
    }),
  );

  // 批量归档
  fireEvent.click(screen.getAllByRole("checkbox")[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量归档" }));
  const archiveDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(archiveDialog.getByRole("button", { name: "确认批量归档活动" }));
  await waitFor(() =>
    expect(archiveBody).toEqual({
      items: [{ id: secondActivity.id, expectedVersion: secondActivity.version }],
    }),
  );

  // 批量删除
  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const deleteDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(deleteDialog.getByLabelText("操作理由"), { target: { value: "清理过期活动" } });
  fireEvent.click(deleteDialog.getByRole("button", { name: "确认批量删除活动" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "清理过期活动",
      items: [
        { id: activity.id, expectedVersion: activity.version },
        { id: secondActivity.id, expectedVersion: secondActivity.version },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除活动结果")).toBeDefined();
  expect(resultDialog.getByText("已发布活动须先归档后再删除")).toBeDefined();
});

it("任务规则支持批量启停、批量删除以及批量同步多会员进度（含格式/重复校验与逐人回执）", async () => {
  let statusBody: unknown;
  let deleteBody: unknown;
  let progressBody: unknown;

  server.use(
    http.get("*/api/v1/admin/incentives/tasks", () => HttpResponse.json([task, secondTask])),
    http.post("*/api/v1/admin/incentives/tasks/batch-status", async ({ request }) => {
      statusBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id, status: "SUCCEEDED", version: 6 },
          { id: secondTask.id ?? "", status: "SUCCEEDED", version: 4 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/incentives/tasks/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondTask.id ?? "", status: "SUCCEEDED", version: 4 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.put(
      `*/api/v1/admin/incentives/tasks/${id}/members/batch-progress`,
      async ({ request }) => {
        progressBody = await request.json();
        return HttpResponse.json({
          totalCount: 2,
          succeededCount: 1,
          failedCount: 1,
          items: [
            { id: memberId, status: "SUCCEEDED" },
            {
              id: secondMemberId,
              status: "FAILED",
              errorCode: "RESOURCE_NOT_FOUND",
              detail: "目标会员不存在",
            },
          ],
        } satisfies components["schemas"]["BatchOperationResult"]);
      },
    ),
  );

  await renderRoute("/admin/incentives/tasks");
  await screen.findByText("连续签到");

  // 批量停用
  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量停用" }));
  const statusDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(statusDialog.getByRole("button", { name: "确认批量停用任务" }));
  await waitFor(() =>
    expect(statusBody).toEqual({
      enabled: false,
      items: [
        { id, expectedVersion: 5 },
        { id: secondTask.id, expectedVersion: 3 },
      ],
    }),
  );

  // 批量删除
  fireEvent.click(screen.getAllByRole("checkbox")[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const deleteDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(deleteDialog.getByLabelText("操作理由"), { target: { value: "清理废弃任务" } });
  fireEvent.click(deleteDialog.getByRole("button", { name: "确认批量删除任务" }));
  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "清理废弃任务",
      items: [{ id: secondTask.id, expectedVersion: 3 }],
    }),
  );

  // 打开「观测任务」行操作 -> 批量同步进度
  await chooseRowAction("批量同步进度", "观测任务");

  const progressDialog = within(await screen.findByRole("dialog"));
  const textarea = progressDialog.getByLabelText(/批量粘贴或编辑/);

  // 粘贴包含格式错误与重复 userId 的行 -> 阻断提交并标出问题
  fireEvent.change(textarea, {
    target: {
      value: ["userId,observedValue", `${memberId},6`, `${memberId} 8`, "not-a-uuid,5"].join("\n"),
    },
  });

  expect(progressDialog.getByText("有效 1 条")).toBeDefined();
  expect(progressDialog.getByText("重复 userId 1 条")).toBeDefined();
  expect(progressDialog.getByText("格式错误 1 条")).toBeDefined();
  expect(progressDialog.getByRole("button", { name: "确认批量同步（1）" })).toHaveProperty(
    "disabled",
    true,
  );

  // 修正为两条合法数据（分别用逗号与空格分隔）后提交
  fireEvent.change(textarea, {
    target: {
      value: `${memberId},6\n${secondMemberId} 4`,
    },
  });

  const submitButton = progressDialog.getByRole("button", { name: "确认批量同步（2）" });
  expect(submitButton).toHaveProperty("disabled", false);
  fireEvent.click(submitButton);

  await waitFor(() =>
    expect(progressBody).toEqual({
      items: [
        { userId: memberId, observedValue: 6 },
        { userId: secondMemberId, observedValue: 4 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText(/批量同步「观测任务」进度结果/)).toBeDefined();
  expect(resultDialog.getByText("目标会员不存在")).toBeDefined();
});
