import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { account, enter, openAction, targetId, targetPath, usersServer } from "./users-fixture";

const server = usersServer();
it("全量替换角色时提示撤回审核员会同时清空分城，并提交完整角色集合", async () => {
  let body: unknown;
  server.use(
    http.put("*/api/v1/admin/users/:id/roles", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("替换角色");
  expect(screen.getByText(/动态分城记录将一并清空/)).toBeDefined();
  fireEvent.click(screen.getByRole("checkbox", { name: "审核员" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "管理员" }));
  enter("操作理由", "权限变更");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toEqual({ roles: ["MEMBER", "ADMIN"], reason: "权限变更", expectedVersion: 7 }),
  );
});
it("撤回审核员全部动态授权时仅可选择启用城市并允许提交空集合", async () => {
  let body: unknown;
  server.use(
    http.put("*/api/v1/admin/users/:id/review-cities", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(targetPath);
  await openAction("替换动态分城");
  const city = await screen.findByRole("checkbox", { name: "成都" });
  expect(screen.queryByRole("checkbox", { name: "杭州" })).toBeNull();
  fireEvent.click(city);
  enter("操作理由", "撤回动态授权");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() => expect(body).toEqual({ cityCodes: [], reason: "撤回动态授权" }));
});
it("非审核员无法打开分城分配且未绑定账号无法发起 Telegram 解绑", async () => {
  server.use(
    http.get(`*/api/v1/admin/users/${targetId}`, () =>
      HttpResponse.json({ ...account, roles: ["MEMBER"], telegram: { bound: false } }),
    ),
  );
  await renderRoute(targetPath);

  expect(await screen.findByRole("button", { name: "替换动态分城" })).toHaveProperty(
    "disabled",
    true,
  );
  expect(screen.getByRole("button", { name: "解绑 Telegram" })).toHaveProperty("disabled", true);
  expect(screen.getByText("该会员没有审核员角色，暂不可分配审核城市。")).toBeDefined();
});

it("切换治理对象后关闭旧授权草稿，再次保存使用新会员的角色与版本", async () => {
  const nextId = "8112e3a4-0115-4ef6-954f-e4538c759557";
  const writes: unknown[] = [];
  server.use(
    http.get(`*/api/v1/admin/users/${nextId}`, () =>
      HttpResponse.json({
        ...account,
        userId: nextId,
        displayName: "西桥读者",
        roles: ["ADMIN"],
        version: 12,
      }),
    ),
    http.put("*/api/v1/admin/users/:id/roles", async ({ params, request }) => {
      writes.push({ id: params.id, body: await request.json() });
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const router = await renderRoute(targetPath);
  await openAction("替换角色");
  enter("操作理由", "上个账号的草稿");

  await act(() => router.navigate({ to: "/admin/users/$userId", params: { userId: nextId } }));
  await screen.findByRole("heading", { name: "西桥读者" });
  expect(screen.queryByRole("dialog")).toBeNull();
  await openAction("替换角色");
  expect(screen.getByLabelText("操作理由")).toHaveProperty("value", "");
  expect(screen.getByRole("checkbox", { name: "审核员" }).getAttribute("aria-checked")).toBe(
    "false",
  );
  enter("操作理由", "核对新账号");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(writes).toEqual([
      { id: nextId, body: { roles: ["ADMIN"], reason: "核对新账号", expectedVersion: 12 } },
    ]),
  );
});
