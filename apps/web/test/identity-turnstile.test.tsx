import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, expect, it, vi } from "vitest";
import { fillCredentials, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

afterEach(() => document.getElementById("cf-turnstile-script")?.remove());

it.each([
  [false, "challenges.cloudflare.com"],
  [true, "challenges.cloudflare-cn.com"],
] as const)("区域开关为 %s 时仅加载 %s 的官方脚本", async (chinaEndpoint, domain) => {
  server.use(
    http.get("*/api/v1/public/auth/registration-challenge", () =>
      HttpResponse.json({
        enabled: true,
        siteKey: "fixture-key",
        action: "register",
        chinaEndpoint,
      }),
    ),
  );

  await renderRoute("/register");
  await screen.findByLabelText("人机验证");

  const scripts = Array.from(document.scripts, (script) => script.src).filter((src) =>
    src.includes("/turnstile/"),
  );
  expect(scripts).toHaveLength(1);
  expect(scripts[0]?.split("?")[0]).toBe(`https://${domain}/turnstile/v0/api.js`);
});

it("区域脚本加载失败后允许原地重试并保留输入", async () => {
  server.use(
    http.get("*/api/v1/public/auth/registration-challenge", () =>
      HttpResponse.json({
        enabled: true,
        siteKey: "fixture-key",
        action: "register",
        chinaEndpoint: true,
      }),
    ),
  );
  await renderRoute("/register");
  await screen.findByLabelText("人机验证");
  fillCredentials(true);
  const script = document.getElementById("cf-turnstile-script");
  if (!script) throw new Error("缺少挑战脚本");

  fireEvent.error(script);
  fireEvent.click(await screen.findByRole("button", { name: "重新加载人机验证" }));

  await screen.findByLabelText("人机验证");
  expect(document.getElementById("cf-turnstile-script")).not.toBe(script);
  expect(screen.getByDisplayValue("river")).toBeDefined();
});

it("启用挑战时使用服务端 siteKey 与 action，提交收到 503 后清除令牌并重置挑战", async () => {
  const received: unknown[] = [];
  let solve: ((token: string) => void) | undefined;
  const reset = vi.fn();
  const renderWidget = vi.fn(
    (_element: HTMLElement, options: { callback: (token: string) => void }) => {
      solve = options.callback;
      return "test-widget";
    },
  );
  vi.stubGlobal("turnstile", { render: renderWidget, remove: vi.fn(), reset });
  server.use(
    http.get("*/api/v1/public/auth/registration-challenge", () =>
      HttpResponse.json({ enabled: true, siteKey: "fixture-key", action: "signup" }),
    ),
    http.post("*/api/v1/public/auth/register", async ({ request }) => {
      received.push(await request.json());
      return HttpResponse.json(
        { traceId: "captcha-trace" },
        { status: 503, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute("/register");
  await screen.findByLabelText("人机验证");
  await waitFor(() =>
    expect(renderWidget).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ sitekey: "fixture-key", action: "signup" }),
    ),
  );
  fillCredentials(true);
  act(() => solve?.("one-time-response"));

  fireEvent.click(screen.getByRole("button", { name: "注册" }));

  expect(await screen.findByText("人机验证已刷新，请重新验证后提交。")).toBeDefined();
  expect(reset).toHaveBeenCalledWith("test-widget");
  expect(received).toEqual([expect.objectContaining({ captchaToken: "one-time-response" })]);
  fireEvent.click(screen.getByRole("button", { name: "注册" }));
  expect(await screen.findByText("请先完成人机验证")).toBeDefined();
  expect(received).toHaveLength(1);
});
