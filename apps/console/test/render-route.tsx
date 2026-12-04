import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { createAppRouter } from "../src/app/router";

export async function renderRoute(path: string): Promise<ReturnType<typeof createAppRouter>> {
  // jsdom 未实现视口滚动，路由在完成导航时会复位滚动位置。
  vi.stubGlobal("scrollTo", () => {});
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  await router.load();
  render(
    <QueryClientProvider client={router.options.context.queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
