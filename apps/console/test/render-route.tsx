import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { createAppRouter } from "../src/app/router";
import { resolveAccountKey, TOUR_IDS, useOnboarding } from "../src/features/onboarding";
import { useTransferDrawer } from "../src/features/transfer";
import type { ConsoleAccount } from "../src/lib/session";

export interface RenderRouteOptions {
  /**
   * 控制台新手引导初始态：
   * - `"completed"`（默认）：为当前会话账号预置入门引导已读态，让非引导业务测试聚焦自身断言；
   * - `"fresh"`：保留当前 `localStorage` 原貌，供引导测试验证首次进入自动弹出与持久化。
   */
  onboarding?: "completed" | "fresh";
}

export async function renderRoute(
  path: string,
  options: RenderRouteOptions = {},
): Promise<ReturnType<typeof createAppRouter>> {
  // jsdom 未实现视口滚动，路由在完成导航时会复位滚动位置。
  vi.stubGlobal("scrollTo", () => {});
  useOnboarding.getState().resetRuntime();
  useTransferDrawer.getState().reset();
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  await router.load();
  if ((options.onboarding ?? "completed") === "completed") {
    const session = router.options.context.queryClient.getQueryData<ConsoleAccount | null>([
      "console",
      "session",
    ]);
    if (session) {
      const accountKey = resolveAccountKey(session);
      useOnboarding.getState().markCompleted(accountKey, TOUR_IDS.adminIntro);
      useOnboarding.getState().markCompleted(accountKey, TOUR_IDS.reviewerIntro);
    }
  }
  render(
    <QueryClientProvider client={router.options.context.queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
