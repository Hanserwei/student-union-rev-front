import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { contentServer } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("显式城市筛选下可独立刷新统计，列表保留当前结果", async () => {
  const stats = vi.fn(),
    list = vi.fn();
  server.use(
    http.get("*/api/v1/admin/content/stats", ({ request }) => {
      stats(new URL(request.url).searchParams.get("cityCode"));
      return HttpResponse.json({
        activeNotices: 1,
        draftAnnouncements: 0,
        publishedAnnouncements: 0,
        publishedEntertainments: 0,
        publishedFaqs: 0,
      });
    }),
    http.get("*/api/v1/admin/content/faqs", () => {
      list();
      return HttpResponse.json({ items: [], totalElements: 0 });
    }),
  );
  await renderRoute("/admin/content/faqs?cityCode=cd");
  await screen.findByText("没有符合条件的FAQ");
  const refresh = screen.getByRole("button", { name: "刷新统计" });
  await waitFor(() => expect(refresh).toHaveProperty("disabled", false));
  fireEvent.click(refresh);
  await waitFor(() => expect(stats).toHaveBeenCalledTimes(2));
  expect(stats).toHaveBeenLastCalledWith("cd");
  expect(list).toHaveBeenCalledTimes(1);
});
