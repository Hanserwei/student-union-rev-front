import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { operationsServer } from "./operations-server";
import { eventHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();
it("批次仍有候选时应沿用已确认的阈值与理由继续下一百条", async () => {
  const writes = vi.fn();
  server.use(
    ...eventHandlers(),
    http.post("*/api/v1/admin/system/events/resubmit-failed", async ({ request }) => {
      writes(await request.json());
      return HttpResponse.json(
        writes.mock.calls.length === 1
          ? { matchedCount: 100, resubmittedCount: 98, hasMore: true }
          : { matchedCount: 4, resubmittedCount: 4, hasMore: false },
      );
    }),
  );
  await renderRoute("/admin/ops/events");
  fireEvent.click(await screen.findByRole("button", { name: "批量重投失败事件" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(/单批最多 100 条/)).toBeDefined();
  fireEvent.change(dialog.getByLabelText("至少已发布秒数（0–86400）"), { target: { value: "60" } });
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: " 恢复发件箱 " } });
  fireEvent.click(dialog.getByRole("button", { name: "确认重投" }));

  await screen.findByText(/本批匹配 100 条，实际接受重投 98 条/);
  const nextBatch = screen.getByRole("button", { name: "继续下一批" });
  await waitFor(() => expect(nextBatch).toHaveProperty("disabled", false));
  fireEvent.click(nextBatch);

  await screen.findByText(/本批匹配 4 条，实际接受重投 4 条/);
  expect(screen.queryByRole("button", { name: "继续下一批" })).toBeNull();
  expect(writes.mock.calls).toEqual(
    Array(2).fill([{ olderThanSeconds: 60, reason: "恢复发件箱" }]),
  );
});
