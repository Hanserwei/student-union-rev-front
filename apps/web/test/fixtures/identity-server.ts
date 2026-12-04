import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, vi } from "vitest";
import { contentServer } from "./content-server";

export const account = {
  userId: "5c53480a-309d-420e-9a9b-b15aa59d9002",
  username: "river",
  displayName: "小河",
  favoriteCount: 2,
  roles: ["MEMBER"],
  telegram: { bound: false },
} satisfies components["schemas"]["MyAccount"];

function applyTestCookie(cookie: string): void {
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom 没有 Cookie Store API，也不会将 Node fetch 的 Set-Cookie 写入页面。
  document.cookie = cookie;
}

export function identityServer(): ReturnType<typeof contentServer> {
  const server = contentServer();
  beforeEach(() => {
    server.use(
      http.get("*/api/v1/public/ping", () => {
        applyTestCookie("XSRF-TOKEN=session-csrf; Path=/");
        return HttpResponse.json({});
      }),
      http.get("*/api/v1/me", () => HttpResponse.json(account)),
      http.get("*/api/v1/me/incentives/summary", () =>
        HttpResponse.json({
          availablePoints: 0,
          frozenPoints: 0,
          totalPoints: 0,
          reputationScore: 0,
          unlockedBadgeCount: 0,
          totalBadgeCount: 0,
          nextBadge: null,
        } satisfies components["schemas"]["IncentiveSummary"]),
      ),
      http.get("*/api/v1/public/auth/registration-challenge", () =>
        HttpResponse.json({ enabled: false }),
      ),
    );
  });
  // 每个用例的认证握手和 Widget 配置均独立。
  afterEach(() => {
    cleanup();
    applyTestCookie("XSRF-TOKEN=; Max-Age=0; Path=/");
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  return server;
}

export function fillCredentials(register = false): void {
  fireEvent.change(screen.getByLabelText("用户名", { exact: true }), {
    target: { value: "river" },
  });
  fireEvent.change(screen.getByLabelText("密码", { exact: true }), {
    target: { value: "aPassword123" },
  });
  if (register)
    fireEvent.change(screen.getByLabelText("确认密码", { exact: true }), {
      target: { value: "aPassword123" },
    });
}
