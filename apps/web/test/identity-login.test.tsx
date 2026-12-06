import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { handOffTelegram, readTelegram } from "../src/features/identity/auth/pending-telegram";
import { account, fillCredentials, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("登录成功后应获取新会话并拒绝外部回跳地址", async () => {
  let submitted: unknown;
  server.use(
    http.post("*/api/v1/public/auth/login", async ({ request }) => {
      submitted = await request.json();
      return HttpResponse.json(account);
    }),
  );
  const router = await renderRoute("/login?redirect=https%3A%2F%2Felsewhere.example");
  await screen.findByLabelText("用户名");
  fillCredentials();

  fireEvent.click(screen.getByRole("button", { name: "登录" }));

  expect(await screen.findByText("小河")).toBeDefined();
  expect(router.state.location.pathname).toBe("/me");
  expect(submitted).toEqual({ username: "river", password: "aPassword123" });
});

it("服务端返回字段错误时在对应登录输入框旁显示提示", async () => {
  server.use(
    http.post("*/api/v1/public/auth/login", () =>
      HttpResponse.json(
        { fieldErrors: [{ field: "username", message: "用户名格式无效" }] },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/login");
  await screen.findByLabelText("用户名");
  fillCredentials();

  fireEvent.click(screen.getByRole("button", { name: "登录" }));

  expect(await screen.findByText("用户名格式无效")).toBeDefined();
  expect(screen.getByLabelText("用户名").getAttribute("aria-invalid")).toBe("true");
});

it("登录被拒绝时统一提示用户名或密码错误", async () => {
  server.use(
    http.post("*/api/v1/public/auth/login", () =>
      HttpResponse.json(
        { detail: "账号不存在" },
        { status: 401, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/login");
  await screen.findByLabelText("用户名");
  fillCredentials();
  const flow = handOffTelegram({ pendingTelegramToken: "stale-proof" });

  fireEvent.click(screen.getByRole("button", { name: "登录" }));

  expect(await screen.findByText("用户名或密码不正确，请重新输入。")).toBeDefined();
  expect(screen.queryByText("账号不存在")).toBeNull();
  expect(readTelegram(flow)).toBeUndefined();
});

it("登录接口异常时提供追踪编号并隐藏字段中的诊断详情", async () => {
  server.use(
    http.post("*/api/v1/public/auth/login", () =>
      HttpResponse.json(
        { fieldErrors: [{ field: "username", message: "内部登录诊断" }], traceId: "login-trace" },
        { status: 503, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/login");
  await screen.findByLabelText("用户名");
  fillCredentials();

  fireEvent.click(screen.getByRole("button", { name: "登录" }));

  expect(await screen.findByText(/login-trace/)).toBeDefined();
  expect(screen.queryByText("内部登录诊断")).toBeNull();
});
