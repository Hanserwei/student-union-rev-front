import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { TransferJobTable } from "../src/features/transfer";
import { catalogKeys } from "../src/lib/catalog-keys";
import { operationsServer } from "./operations-server";
import { BUNDLE_JOB_ID, makeBundleJob } from "./transfer-fixture";

const server = operationsServer();

function renderJobs(): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(catalogKeys.tagGroups, []);
  render(
    <QueryClientProvider client={client}>
      <App>
        <TransferJobTable
          page={0}
          size={20}
          highlightJobId={BUNDLE_JOB_ID}
          pollIntervalMs={80}
          onFilterChange={() => {}}
          onReset={() => {}}
        />
      </App>
    </QueryClientProvider>,
  );
  return client;
}

it("任务列表轮询 CLI 的 JSON 迁移任务，首次写入完成后刷新字典，再次读取终态不重复刷新", async () => {
  let reads = 0;
  server.use(
    http.get("*/api/v1/admin/data-transfer/jobs", () => {
      reads++;
      const job = makeBundleJob({
        format: "JSON",
        status: reads === 1 ? "RUNNING" : "SUCCEEDED",
        processedRows: reads === 1 ? 1 : 5,
        version: reads,
        durationMs: reads * 1000,
      });
      return HttpResponse.json({ items: [job], totalElements: 1 });
    }),
  );
  const client = renderJobs();

  expect(await screen.findByText("执行中")).toBeDefined();
  expect(screen.getByText("JSON 清单")).toBeDefined();
  expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(false);
  expect(await screen.findByText("已完成")).toBeDefined();
  await waitFor(() =>
    expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(true),
  );

  client.setQueryData(catalogKeys.tagGroups, []);
  fireEvent.click(screen.getByRole("button", { name: "刷新进度" }));
  await screen.findByText("耗时：3.0 秒");
  expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(false);
});

it("资料包预检和全行失败的正式任务结束后不刷新字典，也不将预检行数显示为写入成功", async () => {
  let reads = 0;
  server.use(
    http.get("*/api/v1/admin/data-transfer/jobs", () => {
      const status = ++reads === 1 ? "RUNNING" : "SUCCEEDED";
      const items = [
        makeBundleJob({ status, params: { options: { dryRun: "true" } }, failedRows: 1 }),
        makeBundleJob({ status, id: "80821089-cd0b-496a-8416-c6b91f15939d", failedRows: 5 }),
      ];
      return HttpResponse.json({ items, totalElements: items.length });
    }),
  );
  const client = renderJobs();

  await screen.findByText(/最近预检任务.*已完成/);
  expect(screen.getByText("已处理 5 行 · 预检通过 4 行 · 失败 1 行")).toBeDefined();
  expect(screen.getByText("成功 0")).toBeDefined();
  expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(false);
});
