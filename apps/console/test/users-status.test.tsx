import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import {
  account,
  enter,
  openAction,
  submitReason,
  targetId,
  targetPath,
  usersServer,
} from "./users-fixture";

const server = usersServer();
it("停用会员前拦截空白理由并用读取时的版本确认", async () => {
  let body: unknown;
  server.use(
    http.post("*/api/v1/admin/users/:id/suspend", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("停用账号");
  enter("操作理由", "  ");
  expect(screen.getByRole("button", { name: "确认停用账号" })).toHaveProperty("disabled", true);
  submitReason("停用账号", "  复核完成  ");

  await screen.findByText("账号已停用，全部活跃会话已吊销。");
  expect(body).toEqual({ reason: "复核完成", expectedVersion: 7 });
});
it("恢复已停用的会员时提交理由与版本", async () => {
  let body: unknown;
  server.use(
    http.get(`*/api/v1/admin/users/${targetId}`, () =>
      HttpResponse.json({ ...account, status: "SUSPENDED" }),
    ),
    http.post("*/api/v1/admin/users/:id/activate", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("恢复激活");
  submitReason("恢复激活", "申诉通过");

  await screen.findByText("会员已恢复激活。");
  expect(body).toEqual({ reason: "申诉通过", expectedVersion: 7 });
});
it("冲突后重新加载并再次确认时只使用更新后的版本", async () => {
  let version = 7;
  const writes: unknown[] = [];
  server.use(
    http.get(`*/api/v1/admin/users/${targetId}`, () =>
      HttpResponse.json({
        ...account,
        version,
        displayName: version === 9 ? "东桥读者（已更新）" : account.displayName,
      }),
    ),
    http.post("*/api/v1/admin/users/:id/suspend", async ({ request }) => {
      writes.push(await request.json());
      if (version === 7) {
        version = 9;
        return HttpResponse.json(
          { code: "CONFLICT", detail: "版本已更新" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("停用账号");
  submitReason("停用账号", "复核");
  const refresh = await screen.findByRole("button", { name: "重新加载最新版本" });
  expect(screen.getByRole("button", { name: "确认停用账号" })).toHaveProperty("disabled", true);
  fireEvent.click(refresh);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await screen.findByText("东桥读者（已更新）");
  await openAction("停用账号");
  submitReason("停用账号", "重新确认");

  await waitFor(() =>
    expect(writes).toEqual([
      { reason: "复核", expectedVersion: 7 },
      { reason: "重新确认", expectedVersion: 9 },
    ]),
  );
});
it("当前登录管理员不能停用自身、清除自身会话或移除自身管理员角色", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        userId: targetId,
        roles: ["ADMIN"],
        favoriteCount: 0,
      } satisfies components["schemas"]["MyAccount"]),
    ),
    http.get(`*/api/v1/admin/users/${targetId}`, () =>
      HttpResponse.json({ ...account, roles: ["MEMBER", "ADMIN"] }),
    ),
  );
  await renderRoute(targetPath);
  await screen.findByText("当前登录账号");
  for (const name of ["停用账号", "吊销全部会话", "重置密码"])
    expect(screen.getByRole("button", { name })).toHaveProperty("disabled", true);
  await openAction("替换角色");

  expect(screen.getByRole("checkbox", { name: "管理员" }).getAttribute("aria-checked")).toBe(
    "true",
  );
  const admin = screen.getByRole("checkbox", { name: "管理员" });
  expect(admin.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(admin);
  expect(admin.getAttribute("aria-checked")).toBe("true");
});
