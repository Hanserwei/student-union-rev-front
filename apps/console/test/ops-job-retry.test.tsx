import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { operationsServer } from "./operations-server";
import { job, mediaHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();
it.each([
  { reason: "资产已销毁", patch: { purgedAt: "2026-07-14T00:00:00Z" } },
  { reason: "已超过有效保留期", patch: { retentionExpiresAt: "2001-05-01T00:00:00Z" } },
  { reason: "仅失败任务可重置", patch: { status: "PROCESSING" } },
] as const)("任务不符合重置条件时应禁用重试并说明“$reason”", async ({ reason, patch }) => {
  server.use(...mediaHandlers([{ ...job, ...patch }]));

  await renderRoute("/admin/ops/media");

  const row = await screen.findByRole("row", { name: new RegExp(job.jobId) });
  expect(within(row).getByRole("button", { name: "重置重试" })).toHaveProperty("disabled", true);
  expect(within(row).getByText(reason)).toBeDefined();
});

it("失败任务在保留期内时应按理由重置并显示排队后的快照", async () => {
  const observed = vi.fn();
  let reset = false;
  server.use(...mediaHandlers());
  server.use(
    http.get("*/api/v1/admin/media/jobs", () =>
      HttpResponse.json({
        items: [reset ? { ...job, status: "PENDING", attempts: 0 } : job],
        totalElements: 1,
      }),
    ),
    http.post("*/api/v1/admin/media/jobs/:id/retry", async ({ params, request }) => {
      observed(params.id, await request.json());
      reset = true;
      return HttpResponse.json({ ...job, status: "PENDING", attempts: 0 });
    }),
  );
  await renderRoute("/admin/ops/media");

  fireEvent.click(await screen.findByRole("button", { name: "重置重试" }));
  fireEvent.change(await screen.findByLabelText("操作理由"), {
    target: { value: " 已恢复处理服务 " },
  });
  fireEvent.click(screen.getByRole("button", { name: "确认重置重试" }));

  await screen.findByRole("cell", { name: "PENDING" });
  await waitFor(() =>
    expect(observed).toHaveBeenCalledWith(job.jobId, { reason: "已恢复处理服务" }),
  );
});
