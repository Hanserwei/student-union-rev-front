import type { components } from "@student-union/api-client";
import { ApiProblemError } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildTransferDownloadUrl,
  downloadTransferArtifact,
  downloadTransferTemplate,
  type TransferJob,
} from "../src/features/transfer";
import { operationsServer } from "./operations-server";

const server = operationsServer();

afterEach(() => {
  vi.restoreAllMocks();
});

const SAMPLE_JOB_ID = "3c1b2e44-1122-4a5b-8c9d-0123456789ab";

function makeJob(overrides: Partial<TransferJob> = {}): TransferJob {
  return {
    id: SAMPLE_JOB_ID,
    direction: "EXPORT",
    dataset: "audit-logs",
    format: "XLSX",
    status: "SUCCEEDED",
    processedRows: 120_000,
    failedRows: 0,
    fileSizeBytes: 85 * 1024 * 1024,
    durationMs: 14_200,
    resultAvailable: true,
    errorsAvailable: false,
    version: 3,
    createdAt: "2026-12-10T10:00:00Z",
    ...overrides,
  } satisfies components["schemas"]["TransferJobView"];
}

function spyNativeAnchorDownload() {
  const createObjectURL = vi.spyOn(URL, "createObjectURL");
  const clicked: { href: string; download: string; rel: string }[] = [];
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push({ href: this.href, download: this.download, rel: this.rel });
  });
  return { createObjectURL, clickSpy, clicked };
}

describe("异步任务原生流式下载（downloadTransferArtifact）", () => {
  it("拒绝非法任务编号，防止路径穿越或非同源跳转", () => {
    expect(() => buildTransferDownloadUrl("12345678", "result")).toThrow("无效的任务编号");
    expect(() => buildTransferDownloadUrl("../etc/passwd", "result")).toThrow("无效的任务编号");
    expect(() => buildTransferDownloadUrl("https://evil.example/a", "errors")).toThrow(
      "无效的任务编号",
    );
  });

  it("导出成品先经元数据预检，再通过同源原生链接流式下载且不读入 Blob 内存", async () => {
    const { createObjectURL, clickSpy, clicked } = spyNativeAnchorDownload();
    const binaryHits: string[] = [];

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => HttpResponse.json(makeJob())),
      http.get("*/api/v1/admin/data-transfer/jobs/:id/result", ({ request }) => {
        binaryHits.push(request.url);
        return new HttpResponse("should-not-fetch-as-blob");
      }),
    );

    const outcome = await downloadTransferArtifact({ job: makeJob(), kind: "result" });

    expect(outcome.url).toBe(
      `http://localhost:5174/api/v1/admin/data-transfer/jobs/${SAMPLE_JOB_ID}/result`,
    );
    expect(outcome.filename).toBe("audit-logs.xlsx");
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clicked).toEqual([
      {
        href: `http://localhost:5174/api/v1/admin/data-transfer/jobs/${SAMPLE_JOB_ID}/result`,
        download: "audit-logs.xlsx",
        rel: "noopener",
      },
    ]);
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(binaryHits).toEqual([]);
    expect(document.querySelectorAll("a[download]").length).toBe(0);
  });

  it("导入错误明细回执通过同源 /errors 原生流式下载且文件名固定为 .xlsx", async () => {
    const { createObjectURL, clicked } = spyNativeAnchorDownload();
    const importJob = makeJob({
      direction: "IMPORT",
      dataset: "speech-samples",
      format: "CSV",
      processedRows: 5_000,
      failedRows: 12,
      resultAvailable: false,
      errorsAvailable: true,
    });

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => HttpResponse.json(importJob)),
    );

    const outcome = await downloadTransferArtifact({ job: importJob, kind: "errors" });

    expect(outcome.filename).toBe("speech-samples-errors.xlsx");
    expect(clicked).toEqual([
      {
        href: `http://localhost:5174/api/v1/admin/data-transfer/jobs/${SAMPLE_JOB_ID}/errors`,
        download: "speech-samples-errors.xlsx",
        rel: "noopener",
      },
    ]);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("附件已过保留期时在预检阶段阻断下载并抛出明确中文提示", async () => {
    const { clickSpy } = spyNativeAnchorDownload();

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () =>
        HttpResponse.json(makeJob({ resultAvailable: false })),
      ),
    );

    await expect(downloadTransferArtifact({ job: makeJob(), kind: "result" })).rejects.toThrow(
      "导出成品已过期或暂不可下载",
    );
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("元数据接口返回 404 RFC 9457 错误时抛出 ApiProblemError 且不触发跳转", async () => {
    const { clickSpy } = spyNativeAnchorDownload();

    server.use(
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () =>
        HttpResponse.json(
          {
            code: "RESOURCE_NOT_FOUND",
            detail: "任务不存在",
            traceId: "trace-job-404",
          },
          { status: 404, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    let caught: unknown;
    try {
      await downloadTransferArtifact({ job: makeJob(), kind: "result" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ApiProblemError);
    expect((caught as ApiProblemError).traceId).toBe("trace-job-404");
    expect(clickSpy).not.toHaveBeenCalled();
  });
});

it("未提供模板的数据集和不在白名单中的路径均不能触发下载", () => {
  const { clickSpy } = spyNativeAnchorDownload();

  for (const dataset of [
    "speech-samples",
    "users",
    "../jobs",
    "catalog-bundle?city=cd",
    "https://example.com/",
  ]) {
    expect(() => downloadTransferTemplate(dataset)).toThrow();
  }

  expect(clickSpy).not.toHaveBeenCalled();
});
