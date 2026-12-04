import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { enter, openAction, submitReason, targetPath, usersServer } from "./users-fixture";

const server = usersServer();
it("重置密码要求两次输入一致并显示实际吊销的设备数", async () => {
  const writes: unknown[] = [];
  server.use(
    http.post("*/api/v1/admin/users/:id/password/reset", async ({ request }) => {
      writes.push(await request.json());
      return HttpResponse.json({ revokedSessionCount: 2 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("重置密码");
  expect(screen.getByLabelText("新密码")).toHaveProperty("type", "password");
  enter("新密码", "Extensive92");
  enter("确认新密码", "Otherpass3");
  enter("操作理由", "核验本人");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  await screen.findByText("两次输入的密码不一致");
  expect(writes).toHaveLength(0);
  enter("确认新密码", "Extensive92");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await screen.findByText("密码已重置，实际吊销 2 台设备的会话。");
  expect(writes).toEqual([{ newPassword: "Extensive92", reason: "核验本人", expectedVersion: 7 }]);
  expect(screen.queryByLabelText("新密码")).toBeNull();
});
it("全量吊销时仅发送治理理由并展示服务端实际吊销数", async () => {
  let body: unknown;
  server.use(
    http.post("*/api/v1/admin/users/:id/sessions/revoke-all", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ revokedSessionCount: 3 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("吊销全部会话");
  submitReason("吊销全部会话", "账号失窃");

  await screen.findByText("实际吊销 3 台设备的会话。");
  expect(body).toEqual({ reason: "账号失窃" });
});
it("Telegram 解绑保留既有邀请记录并送出目标账号版本", async () => {
  let body: unknown;
  server.use(
    http.delete("*/api/v1/admin/users/:id/telegram", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("解绑 Telegram");
  expect(screen.getByText("解绑后保留既有邀请资格事件与奖励流水。")).toBeDefined();
  submitReason("解绑 Telegram", "核实风险");

  await waitFor(() => expect(body).toEqual({ reason: "核实风险", expectedVersion: 7 }));
});
it("绑定已被其他管理员移除时展示可恢复的中文提示", async () => {
  server.use(
    http.delete("*/api/v1/admin/users/:id/telegram", () => new HttpResponse(null, { status: 404 })),
  );
  await renderRoute(targetPath);
  await openAction("解绑 Telegram");
  submitReason("解绑 Telegram", "复核");

  expect(
    await screen.findByText("该会员或 Telegram 绑定已不存在。请刷新账号详情查看当前状态。"),
  ).toBeDefined();
});
