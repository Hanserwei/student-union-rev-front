import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";

const invites = {
  inviteCode: "A+B",
  qualifiedCount: 4,
  pendingCount: 2,
  records: {
    totalElements: 3,
    items: [
      {
        maskedDisplayName: "林**",
        telegramBound: true,
        createdAt: "2026-08-01T01:23:00Z",
        qualifiedAt: "2026-08-03T01:23:00Z",
      },
    ],
  },
} satisfies components["schemas"]["MyInvites"];
const server = setupServer(
  http.get("*/api/v1/me", () => HttpResponse.json({ userId: "member", favoriteCount: 2 })),
  http.get("*/api/v1/me/invites", ({ request }) =>
    HttpResponse.json(
      new URL(request.url).searchParams.get("page") === "1"
        ? {
            ...invites,
            records: {
              ...invites.records,
              items: [{ maskedDisplayName: "吴**", telegramBound: false }],
            },
          }
        : invites,
    ),
  ),
  http.get("*/api/v1/me/incentives/referral-rewards", () =>
    HttpResponse.json({
      earnedPoints: 137,
    } satisfies components["schemas"]["ReferralRewardSummary"]),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it("邀请统计采用奖励接口的实际入账积分，同时显示邀请人数与脱敏记录", async () => {
  await renderRoute("/me/invites");
  expect(await screen.findByText("137")).toBeDefined();
  for (const value of ["4", "2", "林**", "已绑定 Telegram"])
    expect(screen.getByText(value)).toBeDefined();
});
it("复制专属注册链接时正确编码邀请码", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  try {
    await renderRoute("/me/invites");
    fireEvent.click(await screen.findByRole("button", { name: "复制注册分享链接" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("http://localhost:5173/register?inviteCode=A%2BB"),
    );
  } finally {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});
it("翻页后按 URL 页码读取下一页的邀请记录", async () => {
  const router = await renderRoute("/me/invites?size=1");
  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));
  expect(await screen.findByText("吴**")).toBeDefined();
  expect(router.state.location.search.page).toBe(1);
});
it("游客直达个人邀请时回到登录页并保留原始页码", async () => {
  server.use(http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })));
  const router = await renderRoute("/me/invites?page=2&size=1");
  await screen.findByRole("heading", { name: "登录" });
  expect(router.state.location.search.redirect).toContain("/me/invites?page=2&size=1");
});
