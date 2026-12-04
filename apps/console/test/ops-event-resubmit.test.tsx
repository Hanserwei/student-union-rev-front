import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { operationsServer } from "./operations-server";
import { eventHandlers, publication } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();
it.each([
  ["PROCESSING", "监听器正在处理"],
  ["RESUBMITTED", "已提交重投"],
] as const)("投递处于 %s 时应禁用单条重投", async (status, message) => {
  server.use(...eventHandlers([{ ...publication, status }]));

  await renderRoute("/admin/ops/events");

  const row = await screen.findByRole("row", { name: new RegExp(publication.id) });
  expect(within(row).getByRole("button", { name: "重投事件" })).toHaveProperty("disabled", true);
  expect(within(row).getByText(message)).toBeDefined();
});
it("重投遇到不可读的旧载荷时应展示服务端原因并提供刷新", async () => {
  const reads = vi.fn();
  server.use(...eventHandlers());
  server.use(
    http.get("*/api/v1/admin/system/events/incomplete", () => {
      reads();
      return HttpResponse.json({ items: [publication], totalElements: 1 });
    }),
    http.post("*/api/v1/admin/system/events/:id/resubmit", () =>
      HttpResponse.json(
        { code: "CONFLICT", detail: "旧载荷不可读" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/admin/ops/events");

  fireEvent.click(await screen.findByRole("button", { name: "重投事件" }));
  fireEvent.change(await screen.findByLabelText("操作理由"), {
    target: { value: "恢复监听器后重试" },
  });
  fireEvent.click(screen.getByRole("button", { name: "确认重投事件" }));

  await screen.findByText("旧载荷不可读");
  fireEvent.click(screen.getByRole("button", { name: "刷新状态" }));
  await waitFor(() => expect(reads).toHaveBeenCalledTimes(2));
});
