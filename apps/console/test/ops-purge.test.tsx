import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { operationsServer } from "./operations-server";
import { mediaHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();
it("人工销毁应按每类默认上限提交，并独立显示过期与孤立积压", async () => {
  const write = vi.fn();
  server.use(
    ...mediaHandlers(),
    http.post("*/api/v1/admin/media/maintenance/purge-expired", async ({ request }) => {
      write(await request.json());
      return HttpResponse.json({
        purgedExpiredCount: 47,
        purgedOrphanCount: 50,
        hasMoreExpired: false,
        hasMoreOrphans: true,
      });
    }),
  );
  await renderRoute("/admin/ops/media?cityCode=cd");

  fireEvent.click(await screen.findByRole("button", { name: "人工销毁凭证" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: " 按保留策略销毁 " } });
  fireEvent.click(dialog.getByRole("button", { name: "确认销毁" }));

  await screen.findByText(/已销毁过期资产 47 份、孤立资产 50 份。仍有孤立资产待销毁/);
  expect(screen.queryByText(/仍有过期资产待销毁/)).toBeNull();
  expect(write).toHaveBeenCalledWith({ limit: 50, includeOrphans: true, reason: "按保留策略销毁" });
});
