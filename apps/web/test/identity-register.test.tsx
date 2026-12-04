import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { account, fillCredentials, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("关闭挑战时可使用链接预填的邀请码注册并登录", async () => {
  let body: unknown;
  server.use(
    http.post("*/api/v1/public/auth/register", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(account, { status: 201 });
    }),
  );
  await renderRoute("/register?inviteCode=INV123");
  await screen.findByLabelText("用户名");
  fillCredentials(true);

  expect(screen.queryByLabelText("人机验证")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "注册" }));

  expect(await screen.findByText("小河")).toBeDefined();
  expect(body).toEqual({
    username: "river",
    password: "aPassword123",
    confirmPassword: "aPassword123",
    inviteCode: "INV123",
  });
});

it("两次密码不一致时在确认密码位置显示校验提示", async () => {
  await renderRoute("/register");
  await screen.findByLabelText("用户名");
  fillCredentials(true);
  fireEvent.change(screen.getByLabelText("确认密码", { exact: true }), {
    target: { value: "different" },
  });

  fireEvent.click(screen.getByRole("button", { name: "注册" }));

  expect(await screen.findByText("两次输入的密码不一致")).toBeDefined();
  expect(screen.getByLabelText("确认密码", { exact: true }).getAttribute("aria-invalid")).toBe(
    "true",
  );
});
