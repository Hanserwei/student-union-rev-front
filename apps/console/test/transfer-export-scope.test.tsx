import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { CsvExportButton, type CsvExportButtonRequest } from "../src/lib/csv-export-button";
import { deferred } from "./deferred";
import { operationsServer } from "./operations-server";
import { makeExportJob } from "./transfer-fixture";

const server = operationsServer();

function renderButton(request: CsvExportButtonRequest): void {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <CsvExportButton request={request} />
      </App>
    </QueryClientProvider>,
  );
}

function limitResponse(): Response {
  return HttpResponse.json(
    {
      code: "BUSINESS_ERROR",
      detail: "单次同步导出最多 10,000 行，请缩小筛选范围或改用异步导出任务",
    },
    {
      status: 400,
      headers: { "Content-Type": "application/problem+json" },
    },
  );
}

it.each([
  { path: "/api/v1/admin/users/export", query: { telegramBound: false } },
  {
    path: "/api/v1/admin/audit-logs/export",
    query: { cityCode: "cd", from: "2026-12-01T00:00:00Z" },
  },
] as const)("在 $path 有异步契约无法表达的条件时仅提供当前筛选的快速导出", async (request) => {
  server.use(http.get(`*${request.path}`, limitResponse));
  renderButton({ ...request, fallbackFilename: "export.csv" });
  fireEvent.click(screen.getByRole("button", { name: "更多导出选项" }));

  expect(await screen.findByRole("menuitem", { name: "当前筛选仅支持快速导出" })).toBeDefined();
  expect(screen.queryByRole("menuitem", { name: /创建异步大数据导出/ })).toBeNull();
  fireEvent.click(screen.getByRole("menuitem", { name: /快速导出 CSV/ }));
  expect(await screen.findByText("导出 CSV 失败")).toBeDefined();
  expect(screen.queryByRole("button", { name: /改用异步大数据导出/ })).toBeNull();
});

it("快速导出超限后连续点击异步入口只创建一次任务", async () => {
  const pending = deferred();
  const submitted = vi.fn();
  server.use(
    http.get("*/api/v1/admin/users/export", limitResponse),
    http.post("*/api/v1/admin/data-transfer/jobs/exports", async () => {
      submitted();
      await pending.promise;
      return HttpResponse.json(makeExportJob(), { status: 202 });
    }),
  );
  renderButton({ path: "/api/v1/admin/users/export", fallbackFilename: "users.csv" });
  fireEvent.click(screen.getByRole("button", { name: "导出 CSV" }));
  const fallback = await screen.findByRole("button", { name: /改用异步大数据导出/ });
  fireEvent.click(fallback);
  fireEvent.click(fallback);
  pending.resolve();

  expect(await screen.findByText("已创建异步大数据导出任务")).toBeDefined();
  expect(submitted).toHaveBeenCalledTimes(1);
});

it("普通字段校验失败时展示后端原因并保留原表单范围", async () => {
  server.use(
    http.get("*/api/v1/admin/users/export", () =>
      HttpResponse.json(
        {
          code: "VALIDATION_FAILED",
          detail: "格式无效",
          fieldErrors: [{ field: "format", message: "请选择支持的文件格式" }],
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  renderButton({ path: "/api/v1/admin/users/export", fallbackFilename: "users.csv" });
  fireEvent.click(screen.getByRole("button", { name: "导出 CSV" }));

  expect(await screen.findByText("format · 请选择支持的文件格式")).toBeDefined();
  expect(screen.queryByRole("button", { name: /改用异步大数据导出/ })).toBeNull();
});
