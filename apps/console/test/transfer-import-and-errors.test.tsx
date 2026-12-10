import { Blob, File } from "node:buffer";
import type { components } from "@student-union/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransferImportPanel, type TransferJob } from "../src/features/transfer";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const server = operationsServer();

beforeEach(async () => {
  // jsdom 和 Node fetch 的 File/FormData 实现不同，统一为传输层实现以保留 multipart 附件。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const IMPORT_JOB_ID = "77777777-8888-4999-8aaa-bbbbbbbbbbbb";

function makeImportJob(overrides: Partial<TransferJob> = {}): TransferJob {
  return {
    id: IMPORT_JOB_ID,
    direction: "IMPORT",
    dataset: "speech-samples",
    format: "XLSX",
    status: "RUNNING",
    processedRows: 2_000,
    failedRows: 3,
    fileSizeBytes: 18 * 1024 * 1024,
    durationMs: null,
    resultAvailable: false,
    errorsAvailable: false,
    version: 1,
    createdAt: "2026-12-10T09:30:00Z",
    ...overrides,
  } satisfies components["schemas"]["TransferJobView"];
}

function renderImportPanel(pollIntervalMs = 40) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <App>
        <TransferImportPanel pollIntervalMs={pollIntervalMs} />
      </App>
    </QueryClientProvider>,
  );
}

describe("异步大文件导入与错误明细回执下载", () => {
  it("上传 .xlsx 发起异步导入、轮询至完成展示成功/失败汇总并触发错误明细 Excel 原生下载", async () => {
    let detailCalls = 0;
    let uploadedFilename = "";
    let uploadedStrategy: string | null = null;
    let csrfHeader: string | null = null;

    const createObjectURL = vi.spyOn(URL, "createObjectURL");
    const clickedDownloads: { href: string; download: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedDownloads.push({ href: this.href, download: this.download });
    });

    const finishedJob = makeImportJob({
      status: "SUCCEEDED",
      processedRows: 5_000,
      failedRows: 12,
      durationMs: 9_400,
      errorsAvailable: true,
      version: 4,
    });

    server.use(
      http.post("*/api/v1/admin/data-transfer/jobs/imports/:dataset", async ({ request }) => {
        csrfHeader = request.headers.get("X-XSRF-TOKEN");
        uploadedStrategy = new URL(request.url).searchParams.get("writeStrategy");
        const formData = await request.formData();
        const file = formData.get("file");
        uploadedFilename = file && typeof file !== "string" ? file.name : "";
        return HttpResponse.json(
          makeImportJob({ status: "RUNNING", processedRows: 0, failedRows: 0 }),
          {
            status: 202,
          },
        );
      }),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => {
        detailCalls += 1;
        return HttpResponse.json(detailCalls === 1 ? makeImportJob() : finishedJob);
      }),
    );

    renderImportPanel(40);
    const input = screen.getByLabelText("导入文件", { selector: "input" });

    const file = new File(["PK\x03\x04mock-xlsx"], "speech-2026-12.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(/已选文件：speech-2026-12\.xlsx/)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "发起异步导入" }));

    expect(await screen.findByText("导入文件已上传，后台开始处理")).toBeDefined();
    expect(uploadedFilename).toBe("speech-2026-12.xlsx");
    expect(uploadedStrategy).toBe("JDBC_BATCH");
    expect(csrfHeader).toBe("console-test");

    // 轮询完成后展示成功/失败统计与错误明细下载入口。
    expect(await screen.findByText("已完成")).toBeDefined();
    expect(screen.getByText("5,000")).toBeDefined();
    expect(screen.getByText("4,988")).toBeDefined();
    expect(screen.getByText("12")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "下载错误明细 Excel" }));

    await waitFor(() =>
      expect(clickedDownloads).toEqual([
        {
          href: `http://localhost:5174/api/v1/admin/data-transfer/jobs/${IMPORT_JOB_ID}/errors`,
          download: "speech-samples-errors.xlsx",
        },
      ]),
    );
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("选择非 .xlsx/.csv 文件时在客户端拦截并提示格式错误，不发起上传请求", async () => {
    const uploadSpy = vi.fn();
    server.use(
      http.post("*/api/v1/admin/data-transfer/jobs/imports/:dataset", () => {
        uploadSpy();
        return HttpResponse.json(makeImportJob(), { status: 202 });
      }),
    );

    renderImportPanel(5_000);
    const input = screen.getByLabelText("导入文件", { selector: "input" });
    const badFile = new File(["plain text"], "notes.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [badFile] } });

    expect(await screen.findByText("导入文件仅支持 .xlsx 或 .csv 格式。")).toBeDefined();
    expect(screen.getByRole("button", { name: "发起异步导入" })).toHaveProperty("disabled", true);
    expect(uploadSpy).not.toHaveBeenCalled();
  });

  it("进度查询失败时展示追踪编号并允许重试到最新状态", async () => {
    let recovered = false;
    server.use(
      http.post("*/api/v1/admin/data-transfer/jobs/imports/:dataset", () =>
        HttpResponse.json(makeImportJob(), { status: 202 }),
      ),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () =>
        recovered
          ? HttpResponse.json(makeImportJob({ status: "SUCCEEDED" }))
          : HttpResponse.json(
              { code: "INTERNAL_ERROR", traceId: "transfer-progress-503" },
              {
                status: 503,
                headers: { "Content-Type": "application/problem+json" },
              },
            ),
      ),
    );
    renderImportPanel();
    fireEvent.change(screen.getByLabelText("导入文件", { selector: "input" }), {
      target: {
        files: [new File(["telegramUserId,statDate,messageCount,sampledAt"], "sample.csv")],
      },
    });
    await screen.findByText(/已选文件：sample.csv/);
    fireEvent.click(screen.getByRole("button", { name: "发起异步导入" }));
    expect(await screen.findByText("transfer-progress-503")).toBeDefined();
    expect(screen.queryByRole("button", { name: "取消任务" })).toBeNull();

    recovered = true;
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(await screen.findByText("已完成")).toBeDefined();
  });

  it("发言日榜页点击异步大文件导入直接打开任务中心抽屉并定位到导入页签", async () => {
    server.use(
      http.get("*/api/v1/admin/incentives/rankings/:statDate", ({ params }) =>
        HttpResponse.json({
          statDate: String(params.statDate),
          participantCount: 0,
          settled: false,
          rankings: { items: [], totalElements: 0 },
        } satisfies components["schemas"]["AdminRankingDay"]),
      ),
    );

    await renderRoute("/admin/incentives/rankings?statDate=2026-12-09");
    fireEvent.click(await screen.findByRole("button", { name: "异步大文件导入" }));

    expect(await screen.findByText("导入导出任务中心")).toBeDefined();
    expect(await screen.findByText("点击选择或拖拽 .xlsx / .csv 文件到此处")).toBeDefined();
  });
});
