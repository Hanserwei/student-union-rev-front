import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { auditHandlers, auditRecord } from "./audit-fixture";
import { renderRoute } from "./render-route";

const worker = setupWorker(
  http.get("*/api/v1/me", () => HttpResponse.json({ roles: ["ADMIN"], favoriteCount: 0 })),
);
beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  worker.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => worker.stop());

it("点击审计行应在侧抽屉显示格式化的只读 JSON", async () => {
  worker.use(...auditHandlers());
  await renderRoute("/admin/audit-logs");

  fireEvent.click(await screen.findByRole("cell", { name: "设备遗失" }));

  const drawer = await screen.findByRole("dialog", { name: "审计详情" });
  expect(within(drawer).getByText(/revokedSessionCount/).textContent).toBe(
    '{\n  "revokedSessionCount": 3\n}',
  );
  fireEvent.click(within(drawer).getByRole("button", { name: "关闭" }));
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

it("遇到旧版非 JSON 详情时应保留原文并按纯文本显示", async () => {
  const original = "原始记录 <strong>设备遗失</strong>";
  worker.use(...auditHandlers(undefined, original));
  await renderRoute("/admin/audit-logs");

  fireEvent.click(await screen.findByRole("button", { name: "查看详情" }));

  const drawer = await screen.findByRole("dialog", { name: "审计详情" });
  expect(within(drawer).getByText(original).childElementCount).toBe(0);
});

it("点击追踪编号的复制按钮应写入完整编号并保持抽屉关闭", async () => {
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  worker.use(...auditHandlers());
  await renderRoute("/admin/audit-logs");

  fireEvent.click(await screen.findByRole("button", { name: "复制追踪编号" }));

  await screen.findByText("已复制");
  expect(write).toHaveBeenCalledWith(auditRecord.traceId);
  expect(screen.queryByRole("dialog")).toBeNull();
});
