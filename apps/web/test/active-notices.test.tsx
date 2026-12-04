import type { components } from "@student-union/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { ActiveNotices } from "../src/features/regions";

const server = setupServer(
  http.get("*/api/v1/public/notices/active", () =>
    HttpResponse.json([
      {
        id: "notice-1",
        title: "周末活动安排",
        summary: "近期开放时段",
        content: "详情请查阅 **公开日程**。",
        links: [{ label: "活动日历", url: "https://example.org/calendar" }],
      },
    ] satisfies components["schemas"]["NoticeView"][]),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});
afterAll(() => server.close());

function showNotices(client: QueryClient): void {
  render(
    <QueryClientProvider client={client}>
      <ActiveNotices />
    </QueryClientProvider>,
  );
}

it("展开通知时应展示摘要、格式化正文与安全外链", async () => {
  showNotices(new QueryClient());
  const button = await screen.findByRole("button", { name: "周末活动安排" });
  expect(screen.queryByText("近期开放时段")).toBeNull();

  fireEvent.click(button);

  expect((await screen.findByText("公开日程")).tagName).toBe("STRONG");
  expect(screen.getByText("近期开放时段")).toBeDefined();
  expect(screen.getByRole("link", { name: "活动日历" }).getAttribute("rel")).toBe(
    "noopener noreferrer",
  );
});

it("会话内已关闭的通知在重新进入车库时应继续隐藏", async () => {
  const client = new QueryClient();
  showNotices(client);
  fireEvent.click(await screen.findByRole("button", { name: "关闭本条通知" }));

  cleanup();
  showNotices(client);

  expect(screen.queryByRole("button", { name: "周末活动安排" })).toBeNull();
});
