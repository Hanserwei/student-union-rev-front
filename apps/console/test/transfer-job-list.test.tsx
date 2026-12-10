import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TransferJobTable } from "../src/features/transfer";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";
import { EXPORT_JOB_ID, makeExportJob } from "./transfer-fixture";

const server = operationsServer();
const RUNNING_JOB_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

afterEach(() => {
  vi.restoreAllMocks();
});

function renderTaskCenter(pollIntervalMs: number): void {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App>
        <TransferJobTable
          page={0}
          size={20}
          pollIntervalMs={pollIntervalMs}
          onFilterChange={() => {}}
          onReset={() => {}}
        />
      </App>
    </QueryClientProvider>,
  );
}

describe("任务进度与取消", () => {
  it("运行中任务自动按需轮询刷新直到完成，完成后点击下载触发同源原生流式下载", async () => {
    let listCalls = 0;
    const createObjectURL = vi.spyOn(URL, "createObjectURL");
    const clickedHrefs: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedHrefs.push(this.href);
    });

    const completedJob = makeExportJob({
      status: "SUCCEEDED",
      processedRows: 100_000,
      totalRows: 100_000,
      fileSizeBytes: 120 * 1024 * 1024,
      durationMs: 18_500,
      resultAvailable: true,
      version: 5,
    });

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs", () => {
        listCalls += 1;
        const job =
          listCalls === 1
            ? makeExportJob({ status: "RUNNING", processedRows: 40_000 })
            : completedJob;
        return HttpResponse.json({ items: [job], totalElements: 1 });
      }),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => HttpResponse.json(completedJob)),
    );

    renderTaskCenter(40);

    expect(await screen.findByText("执行中")).toBeDefined();
    expect(await screen.findByText("已完成")).toBeDefined();
    expect(screen.getByText("大小：120.0 MB")).toBeDefined();
    expect(screen.getByText("耗时：18.5 秒")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "下载结果" }));

    await waitFor(() =>
      expect(clickedHrefs).toEqual([
        `http://localhost:5174/api/v1/admin/data-transfer/jobs/${EXPORT_JOB_ID}/result`,
      ]),
    );
    expect(createObjectURL).not.toHaveBeenCalled();

    // 进入终态后不再继续轮询。
    const callsAfterDone = listCalls;
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(listCalls).toBe(callsAfterDone);
  });

  it("取消运行中任务时携带乐观锁 expectedVersion 并刷新为已取消状态", async () => {
    let cancelPayload: Record<string, unknown> | null = null;
    let cancelled = false;

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs", () =>
        HttpResponse.json({
          items: [
            makeExportJob({
              id: RUNNING_JOB_ID,
              status: cancelled ? "CANCELLED" : "RUNNING",
              version: cancelled ? 8 : 7,
            }),
          ],
          totalElements: 1,
        }),
      ),
      http.post("*/api/v1/admin/data-transfer/jobs/:id/cancel", async ({ request }) => {
        cancelPayload = (await request.json()) as Record<string, unknown>;
        cancelled = true;
        return HttpResponse.json(
          makeExportJob({ id: RUNNING_JOB_ID, status: "CANCELLED", version: 8 }),
        );
      }),
    );

    renderTaskCenter(5_000);

    fireEvent.click(await screen.findByRole("button", { name: "取消任务" }));
    fireEvent.click(await screen.findByRole("button", { name: "确认取消" }));

    expect(await screen.findByText("已提交任务取消请求")).toBeDefined();
    expect(await screen.findByText("已取消")).toBeDefined();
    expect(cancelPayload).toEqual({ expectedVersion: 7 });
  });

  it("轮询在取消确认期间推进版本时仍按原版本提交并在冲突后刷新", async () => {
    let conflictTriggered = false;
    let progressed = false;
    let submitted: unknown;

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs", () =>
        HttpResponse.json({
          items: [
            makeExportJob({
              id: RUNNING_JOB_ID,
              status: conflictTriggered ? "SUCCEEDED" : "RUNNING",
              resultAvailable: conflictTriggered,
              processedRows: progressed ? 40_001 : 40_000,
              version: progressed ? 9 : 4,
            }),
          ],
          totalElements: 1,
        }),
      ),
      http.post("*/api/v1/admin/data-transfer/jobs/:id/cancel", async ({ request }) => {
        submitted = await request.json();
        conflictTriggered = true;
        return HttpResponse.json(
          {
            code: "CONFLICT",
            detail: "任务版本已变化，请刷新后重试",
          },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }),
    );

    renderTaskCenter(50);

    fireEvent.click(await screen.findByRole("button", { name: "取消任务" }));
    await screen.findByRole("button", { name: "确认取消" });
    progressed = true;
    await screen.findByText("已处理 40,001 行");
    fireEvent.click(await screen.findByRole("button", { name: "确认取消" }));

    expect(await screen.findByText("任务状态已更新")).toBeDefined();
    expect(await screen.findByText("已完成")).toBeDefined();
    expect(submitted).toEqual({ expectedVersion: 4 });
  });
});

it("历史链接的页码超过后端偏移上限时按有效页请求并替换历史项", async () => {
  const pages: string[] = [];
  server.use(
    http.get("*/api/v1/admin/data-transfer/jobs", ({ request }) => {
      pages.push(new URL(request.url).searchParams.get("page") ?? "");
      return HttpResponse.json({ items: [], totalElements: 0 });
    }),
  );

  const router = await renderRoute("/admin/ops/transfers?status=FAILED&page=999999&size=50");

  await waitFor(() => expect(pages).toEqual(["200", "0"]));
  expect(router.state.location.search).toMatchObject({ status: "FAILED", page: 0 });
  expect(router.history.length).toBe(1);
});

it("缺少账号编号时仅看本人筛选不会发出全量查询", async () => {
  const list = vi.fn();
  server.use(
    http.get("*/api/v1/admin/data-transfer/jobs", () => {
      list();
      return HttpResponse.json({ items: [], totalElements: 0 });
    }),
  );
  await renderRoute("/admin/ops/transfers?mine=true");
  expect(await screen.findByText("当前会话缺少用户编号，无法查询本人创建的任务。")).toBeDefined();
  expect(list).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "查看全部任务" }));
  await waitFor(() => expect(list).toHaveBeenCalledOnce());
});
