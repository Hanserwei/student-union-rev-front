import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import type { TransferJob } from "../src/features/transfer";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";
import { makeExportJob } from "./transfer-fixture";

const server = operationsServer();

describe("异步导出", () => {
  it("从操作审计页下拉创建异步大数据导出后自动弹出任务中心抽屉并展示新任务", async () => {
    let submittedBody: Record<string, unknown> | null = null;
    let csrfHeader: string | null = null;

    server.use(
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])),
      http.get("*/api/v1/admin/audit-logs/facets", () =>
        HttpResponse.json({ modules: [], actions: [], targetTypes: [] }),
      ),
      http.get("*/api/v1/admin/audit-logs", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.post("*/api/v1/admin/data-transfer/jobs/exports", async ({ request }) => {
        csrfHeader = request.headers.get("X-XSRF-TOKEN");
        submittedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(makeExportJob({ status: "PENDING", processedRows: 0 }), {
          status: 202,
        });
      }),
      http.get("*/api/v1/admin/data-transfer/jobs", () =>
        HttpResponse.json({
          items: [makeExportJob({ status: "PENDING", processedRows: 0 })],
          totalElements: 1,
        }),
      ),
    );

    await renderRoute("/admin/audit-logs?from=2026-12-01T00:00:00Z&to=2026-12-10T00:00:00Z");

    fireEvent.click(await screen.findByRole("button", { name: "更多导出选项" }));
    fireEvent.click(await screen.findByText("创建异步大数据导出（Excel .xlsx）"));

    expect(await screen.findByText("导入导出任务中心")).toBeDefined();
    expect(await screen.findByText("排队中")).toBeDefined();
    expect(csrfHeader).toBe("console-test");
    expect(submittedBody).toEqual({
      dataset: "audit-logs",
      format: "XLSX",
      from: "2026-12-01T00:00:00Z",
      to: "2026-12-10T00:00:00Z",
    });
  });

  it("在独立任务中心页面可通过新建异步导出页签提交任务并自动切换回列表展示", async () => {
    let submitted: Record<string, unknown> | null = null;
    const jobs: TransferJob[] = [];

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs", () =>
        HttpResponse.json({ items: jobs, totalElements: jobs.length }),
      ),
      http.post("*/api/v1/admin/data-transfer/jobs/exports", async ({ request }) => {
        submitted = (await request.json()) as Record<string, unknown>;
        const created = makeExportJob({
          dataset: "audit-logs",
          format: "XLSX",
          status: "PENDING",
          processedRows: 0,
        });
        jobs.splice(0, jobs.length, created);
        return HttpResponse.json(created, { status: 202 });
      }),
    );

    const router = await renderRoute("/admin/ops/transfers?tab=export&status=FAILED&page=2");
    expect(await screen.findByRole("heading", { name: "导入导出任务中心" })).toBeDefined();

    expect(screen.getByRole("tab", { name: /新建异步导出/ }).getAttribute("aria-selected")).toBe(
      "true",
    );
    fireEvent.click(await screen.findByRole("button", { name: "提交异步导出任务" }));

    expect(await screen.findByText("已创建异步大数据导出任务")).toBeDefined();
    expect(await screen.findByText("排队中")).toBeDefined();
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ tab: "jobs", page: 0 });
      expect(router.state.location.search).not.toHaveProperty("status");
    });
    expect(submitted).toEqual({
      dataset: "audit-logs",
      format: "XLSX",
      readStrategy: "KEYSET",
      from: null,
      to: null,
    });
  });

  it("手输无效 UTC 时间时在字段旁提示并保留表单", async () => {
    await renderRoute("/admin/ops/transfers?tab=export");
    const from = await screen.findByLabelText("起始时间（UTC，可选）");
    fireEvent.change(from, { target: { value: "无效时间" } });
    fireEvent.change(screen.getByLabelText("截止时间（UTC，可选）"), {
      target: { value: "2026-12-10T00:00:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "提交异步导出任务" }));
    await waitFor(() => expect(from.getAttribute("aria-invalid")).toBe("true"));
    expect(await screen.findByText("请输入有效的 UTC 日期时间")).toBeDefined();
  });

  it("服务端拒绝时间边界时将具体原因关联到对应字段", async () => {
    server.use(
      http.post("*/api/v1/admin/data-transfer/jobs/exports", () =>
        HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            detail: "导出区间无效",
            fieldErrors: [{ field: "to", message: "截止时间超出可导出范围" }],
          },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    await renderRoute("/admin/ops/transfers?tab=export");
    fireEvent.click(await screen.findByRole("button", { name: "提交异步导出任务" }));
    const to = screen.getByLabelText("截止时间（UTC，可选）");
    await waitFor(() => expect(to.getAttribute("aria-invalid")).toBe("true"));
    expect(document.getElementById(to.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "截止时间超出可导出范围",
    );
  });
});
