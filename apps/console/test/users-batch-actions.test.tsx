import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";
import { account, actorId, stats, targetId, usersServer } from "./users-fixture";

const server = usersServer();

const secondUserId = "77a14f66-28a4-4f19-a9f8-6520e37a8c21";

const listRows: components["schemas"]["AdminUserSummary"][] = [
  {
    userId: targetId,
    username: account.username,
    displayName: account.displayName,
    status: "ACTIVE",
    roles: ["MEMBER", "REVIEWER"],
    telegramBound: true,
    version: 7,
  },
  {
    userId: actorId,
    username: "admin_self",
    displayName: "当前管理员",
    status: "ACTIVE",
    roles: ["ADMIN"],
    telegramBound: false,
    version: 3,
  },
  {
    userId: secondUserId,
    username: "suspended_member",
    displayName: "停用成员",
    status: "SUSPENDED",
    roles: ["MEMBER"],
    telegramBound: false,
    version: 2,
  },
];

it("会员列表支持批量停用（含自身提前提示与冲突回执）、批量恢复与批量吊销会话", async () => {
  let suspendBody: unknown;
  let activateBody: unknown;
  let revokeBody: unknown;

  server.use(
    http.get("*/api/v1/admin/users", () =>
      HttpResponse.json({ items: listRows, totalElements: listRows.length }),
    ),
    http.post("*/api/v1/admin/users/batch-suspend", async ({ request }) => {
      suspendBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: targetId, status: "SUCCEEDED", version: 8 },
          {
            id: actorId,
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "不能停用当前登录管理员账号",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/users/batch-activate", async ({ request }) => {
      activateBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondUserId, status: "SUCCEEDED", version: 3 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/users/batch-revoke-sessions", async ({ request }) => {
      revokeBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: targetId, status: "SUCCEEDED" }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/users");
  await screen.findByText("当前管理员");

  // 勾选普通成员与当前登录管理员，触发批量停用
  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);

  expect(screen.getByText(/已含当前登录管理员/)).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "批量停用" }));
  const suspendDialog = within(await screen.findByRole("dialog"));
  expect(suspendDialog.getByText(/包含您正在登录的管理员账号/)).toBeDefined();
  fireEvent.change(suspendDialog.getByLabelText("操作理由"), {
    target: { value: "违规行为批量停用" },
  });
  fireEvent.click(suspendDialog.getByRole("button", { name: "确认批量停用账号" }));

  await waitFor(() =>
    expect(suspendBody).toEqual({
      reason: "违规行为批量停用",
      items: [
        { id: targetId, expectedVersion: 7 },
        { id: actorId, expectedVersion: 3 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量停用账号结果")).toBeDefined();
  expect(resultDialog.getByText("不能停用当前登录管理员账号")).toBeDefined();
  fireEvent.click(resultDialog.getByRole("button", { name: "关闭并刷新列表" }));

  // 取消保留的管理员勾选，勾选停用成员执行批量恢复
  fireEvent.click(screen.getByRole("button", { name: "清空选择" }));
  const boxesAfterClear = screen.getAllByRole("checkbox");
  fireEvent.click(boxesAfterClear[3] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量恢复" }));
  const activateDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(activateDialog.getByLabelText("操作理由"), {
    target: { value: "申诉核验通过" },
  });
  fireEvent.click(activateDialog.getByRole("button", { name: "确认批量恢复账号" }));

  await waitFor(() =>
    expect(activateBody).toEqual({
      reason: "申诉核验通过",
      items: [{ id: secondUserId, expectedVersion: 2 }],
    }),
  );

  // 批量吊销会话
  const boxesForRevoke = screen.getAllByRole("checkbox");
  fireEvent.click(boxesForRevoke[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量吊销会话" }));
  const revokeDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(revokeDialog.getByLabelText("操作理由"), {
    target: { value: "例行强制登出" },
  });
  fireEvent.click(revokeDialog.getByRole("button", { name: "确认批量吊销会话" }));

  await waitFor(() =>
    expect(revokeBody).toEqual({
      reason: "例行强制登出",
      userIds: [targetId],
    }),
  );
});

it("批量分配审核分城强制要求勾选覆盖确认，并支持清空或替换已启用城市", async () => {
  const bodies: unknown[] = [];

  server.use(
    http.get("*/api/v1/admin/users", () =>
      HttpResponse.json({ items: listRows, totalElements: listRows.length }),
    ),
    http.put("*/api/v1/admin/users/batch-review-cities", async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: targetId, status: "SUCCEEDED" }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/users");
  await screen.findByText("东桥读者");

  fireEvent.click(screen.getAllByRole("checkbox")[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量分配分城" }));

  const dialog = within(await screen.findByRole("dialog"));
  await dialog.findByText(/成都/);
  // 未启用城市杭州不应出现在可选分城中
  expect(dialog.queryByText(/杭州/)).toBeNull();

  // 未勾选覆盖确认时提交应被拦截
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "调整审核分城" } });
  fireEvent.click(dialog.getByRole("button", { name: "确认清空动态分城" }));
  expect(await dialog.findByText("请先勾选确认覆盖既有动态分城")).toBeDefined();
  expect(bodies).toHaveLength(0);

  // 勾选城市与覆盖确认后提交
  fireEvent.click(dialog.getByRole("checkbox", { name: /成都/ }));
  fireEvent.click(dialog.getByRole("checkbox", { name: "此操作将覆盖所选审核员既有动态分城" }));
  fireEvent.click(dialog.getByRole("button", { name: "确认替换动态分城" }));

  await waitFor(() =>
    expect(bodies).toEqual([
      {
        reason: "调整审核分城",
        cityCodes: ["cd"],
        userIds: [targetId],
      },
    ]),
  );
});

it("批量人工调账在网络失败重试时复用相同幂等键，修改金额后生成新键，并展示部分失败回执与刷新统计", async () => {
  const adjustmentRequests = vi.fn();
  const listReads = vi.fn();
  const statsReads = vi.fn();

  server.use(
    http.get("*/api/v1/admin/users/stats", () => {
      statsReads();
      return HttpResponse.json(stats);
    }),
    http.get("*/api/v1/admin/users", () => {
      listReads();
      return HttpResponse.json({ items: listRows, totalElements: listRows.length });
    }),
    http.post("*/api/v1/admin/incentives/accounts/batch-adjustments", async ({ request }) => {
      const payload = (await request.json()) as Record<string, unknown>;
      adjustmentRequests(payload);
      // 前两次请求模拟网络错误，第三次请求（修改金额后）返回部分失败结果
      if (adjustmentRequests.mock.calls.length <= 2) {
        return HttpResponse.error();
      }
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: targetId, status: "SUCCEEDED" },
          {
            id: secondUserId,
            status: "FAILED",
            errorCode: "BUSINESS_ERROR",
            detail: "可用积分余额不足",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/users");
  await screen.findByText("停用成员");

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[3] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量人工调账" }));

  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(/共 2 \/ 100 人/)).toBeDefined();

  fireEvent.change(dialog.getByLabelText("调账金额"), { target: { value: "50" } });
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "活动补偿" } });

  const firstKey = dialog.getByLabelText("批次幂等键").textContent ?? "";
  expect(firstKey).toMatch(/^[\da-f]{32}$/i);

  // 首次提交触发网络错误
  fireEvent.click(dialog.getByRole("button", { name: "确认批量调账" }));
  await dialog.findByRole("button", { name: "重试批量调账" });

  // 仅修改理由不更换幂等键，重试仍发送相同 batchIdempotencyKey
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "活动补偿（重试）" } });
  expect(dialog.getByLabelText("批次幂等键").textContent).toBe(firstKey);
  fireEvent.click(dialog.getByRole("button", { name: "重试批量调账" }));

  await waitFor(() => expect(adjustmentRequests).toHaveBeenCalledTimes(2));
  expect(adjustmentRequests.mock.calls[0]?.[0]).toMatchObject({
    kind: "POINTS",
    direction: "CREDIT",
    amount: 50,
    batchIdempotencyKey: firstKey,
    userIds: [targetId, secondUserId],
  });
  expect(adjustmentRequests.mock.calls[1]?.[0]).toMatchObject({
    amount: 50,
    reason: "活动补偿（重试）",
    batchIdempotencyKey: firstKey,
  });

  // 修改金额后生成新幂等键
  fireEvent.change(dialog.getByLabelText("调账金额"), { target: { value: "80" } });
  const secondKey = dialog.getByLabelText("批次幂等键").textContent ?? "";
  expect(secondKey).toMatch(/^[\da-f]{32}$/i);
  expect(secondKey).not.toBe(firstKey);

  const listReadsBefore = listReads.mock.calls.length;
  const statsReadsBefore = statsReads.mock.calls.length;

  fireEvent.click(dialog.getByRole("button", { name: "确认批量调账" }));

  await waitFor(() => expect(adjustmentRequests).toHaveBeenCalledTimes(3));
  expect(adjustmentRequests.mock.calls[2]?.[0]).toMatchObject({
    amount: 80,
    batchIdempotencyKey: secondKey,
  });

  // 展示部分失败明细并刷新会员列表与统计卡片
  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量人工调账结果")).toBeDefined();
  expect(resultDialog.getByText("可用积分余额不足")).toBeDefined();
  expect(resultDialog.getByText(/停用成员/)).toBeDefined();

  await waitFor(() => {
    expect(listReads.mock.calls.length).toBeGreaterThan(listReadsBefore);
    expect(statsReads.mock.calls.length).toBeGreaterThan(statsReadsBefore);
  });
});
