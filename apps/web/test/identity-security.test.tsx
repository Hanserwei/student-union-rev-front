import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("修改密码提交当前与确认口令并在成功后清空密码输入", async () => {
  let body: unknown;
  server.use(
    http.post("*/api/v1/me/password", async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute("/me/security");
  const current = await screen.findByLabelText<HTMLInputElement>("当前密码", { exact: true });
  fireEvent.change(current, { target: { value: "currentP123" } });
  fireEvent.change(screen.getByLabelText("新密码", { exact: true }), {
    target: { value: "nextPass123" },
  });
  fireEvent.change(screen.getByLabelText("确认新密码", { exact: true }), {
    target: { value: "nextPass123" },
  });

  fireEvent.click(screen.getByRole("button", { name: "保存新密码" }));

  expect(await screen.findByText("密码已更新，其他设备需要重新登录。")).toBeDefined();
  expect(body).toEqual({
    currentPassword: "currentP123",
    newPassword: "nextPass123",
    confirmNewPassword: "nextPass123",
  });
  expect(current.value).toBe("");
});
