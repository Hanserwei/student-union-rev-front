import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { act, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { claimableTask, memberAssets, pointEntry } from "./fixtures/incentive-assets";
import { renderRoute } from "./render-route";

const server = identityServer();
const claimedAt = "2026-08-26T08:00:00Z";
it("成功领取后应刷新任务、可用余额与已访问的积分流水", async () => {
  let claimed = false;
  let claimCount = 0;
  server.use(
    http.get("*/api/v1/me/incentives/tasks", () =>
      HttpResponse.json([
        claimed ? { ...claimableTask, status: "CLAIMED", claimedAt } : claimableTask,
      ]),
    ),
    http.get("*/api/v1/me/incentives/summary", () =>
      HttpResponse.json({ ...memberAssets, availablePoints: claimed ? 128 : 120 }),
    ),
    http.get("*/api/v1/me/incentives/points-ledger", () =>
      HttpResponse.json({ items: claimed ? [{ ...pointEntry, description: "首次发言奖励" }] : [] }),
    ),
    http.post("*/api/v1/me/incentives/tasks/:id/claim", ({ request, params }) => {
      if (params.id !== claimableTask.id || request.headers.get("X-XSRF-TOKEN") !== "session-csrf")
        return new HttpResponse(null, { status: 403 });
      claimCount++;
      claimed = true;
      return HttpResponse.json({ ...claimableTask, status: "CLAIMED", claimedAt });
    }),
  );
  const router = await renderRoute("/me/points");
  await screen.findByText("120");
  await screen.findByText("还没有积分流水");
  await act(() => router.navigate({ to: "/me/tasks" }));

  const button = await screen.findByRole("button", { name: "领取奖励" });
  fireEvent.click(button);
  fireEvent.click(button);

  expect(await screen.findByText("任务奖励已领取")).toBeDefined();
  expect(await screen.findByRole("button", { name: "已领取" })).toHaveProperty("disabled", true);
  expect(screen.getByText(formatLocal(claimedAt))).toBeDefined();
  await act(() => router.navigate({ to: "/me/points", search: { page: 0, size: 20 } }));
  expect(await screen.findByText("首次发言奖励")).toBeDefined();
  expect(screen.getByText("128")).toBeDefined();
  expect(claimCount).toBe(1);
});

it.each([
  [400, "IN_PROGRESS", "任务尚未达到领取条件。", "进行中"],
  [409, "CLAIMED", "这份任务奖励已被领取。", "已领取"],
] as const)(
  "领取返回 %i 时应提示原因并按最新任务状态更新按钮",
  async (status, nextStatus, message, buttonLabel) => {
    let state: components["schemas"]["TaskView"]["status"] = "CLAIMABLE";
    server.use(
      http.get("*/api/v1/me/incentives/tasks", () =>
        HttpResponse.json([{ ...claimableTask, status: state }]),
      ),
      http.post("*/api/v1/me/incentives/tasks/:id/claim", () => {
        state = nextStatus;
        return HttpResponse.json(
          {},
          { status, headers: { "Content-Type": "application/problem+json" } },
        );
      }),
    );
    await renderRoute("/me/tasks");

    fireEvent.click(await screen.findByRole("button", { name: "领取奖励" }));

    expect(await screen.findByText(message)).toBeDefined();
    expect(screen.getByRole("button", { name: buttonLabel })).toHaveProperty("disabled", true);
  },
);
