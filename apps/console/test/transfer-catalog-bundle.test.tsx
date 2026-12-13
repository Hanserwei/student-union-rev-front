import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { catalogKeys } from "../src/lib/catalog-keys";
import { catalogServer } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import { BUNDLE_JOB_ID, bundleUploadPath, makeBundleJob } from "./transfer-fixture";
import { renderImportPanel, selectImportFile, useTransferFiles } from "./transfer-import-fixture";

const server = catalogServer();
useTransferFiles();
const previewId = "581ade20-c3da-4da0-975d-010fb8323554";

describe("车库资料包导入", () => {
  it("默认仅预检 ZIP，保留原件正式导入，轮询到部分成功后可下载 Excel 回执", async () => {
    const requests: unknown[] = [];
    const preview = makeBundleJob({ id: previewId, params: { options: { dryRun: "true" } } });
    const running = makeBundleJob({ status: "RUNNING", processedRows: 0 });
    const finished = makeBundleJob({ failedRows: 2, errorsAvailable: true, version: 4 });
    let reads = 0;
    const downloads: string[][] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push([this.href, this.download]);
    });
    server.use(
      http.post(bundleUploadPath, async ({ request }) => {
        const file = (await request.formData()).get("file");
        const query = Object.fromEntries(new URL(request.url).searchParams);
        requests.push({
          name: file && typeof file !== "string" ? file.name : "",
          query,
          csrf: request.headers.get("X-XSRF-TOKEN"),
          city: request.headers.get("X-City-Code"),
        });
        return HttpResponse.json(query.dryRun === "true" ? preview : running, { status: 202 });
      }),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", ({ params }) =>
        HttpResponse.json(params.id === previewId ? preview : ++reads === 1 ? running : finished),
      ),
    );
    const client = renderImportPanel(50, "catalog-bundle");
    client.setQueryData(catalogKeys.tagGroups, []);
    await selectImportFile("catalog.zip");

    fireEvent.click(screen.getByRole("button", { name: "发起导入预检" }));
    expect(await screen.findByText("通过预检")).toBeDefined();
    expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(false);
    fireEvent.click(screen.getByRole("switch", { name: "仅预检（Dry-Run）" }));
    fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));

    expect(await screen.findByText("执行中")).toBeDefined();
    expect(await screen.findByText("已完成")).toBeDefined();
    expect(screen.getByText("成功行数")).toBeDefined();
    expect(screen.getByText("3")).toBeDefined();
    expect(screen.getByText("2")).toBeDefined();
    expect(screen.queryByRole("list", { name: "已选文件" })).toBeNull();
    expect(screen.getByRole("button", { name: "发起导入预检" })).toHaveProperty("disabled", true);
    expect(requests).toEqual(
      ["true", "false"].map((dryRun) => ({
        name: "catalog.zip",
        query: { dryRun, mediaPolicy: "COVER_PUBLIC_REST_MEMBER", autoCreateDictionaries: "true" },
        csrf: "console-test",
        city: null,
      })),
    );

    fireEvent.click(screen.getByRole("button", { name: "下载错误明细 Excel" }));
    await waitFor(() =>
      expect(downloads).toEqual([
        [
          `${location.origin}/api/v1/admin/data-transfer/jobs/${BUNDLE_JOB_ID}/errors`,
          "catalog-bundle-errors.xlsx",
        ],
      ]),
    );
  });

  it("JSON 清单显式覆盖城市、媒体和兜底编码时应保留关闭字典补全的参数", async () => {
    const received = vi.fn();
    const job = makeBundleJob({ format: "JSON", params: { options: { dryRun: "true" } } });
    server.use(
      http.post(bundleUploadPath, async ({ request }) => {
        const file = (await request.formData()).get("file");
        received(
          Object.fromEntries(new URL(request.url).searchParams),
          file && typeof file !== "string" ? file.name : "",
        );
        return HttpResponse.json(job, { status: 202 });
      }),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => HttpResponse.json(job)),
    );
    renderImportPanel(40, "catalog-bundle");
    await chooseOption("目标城市覆盖（可选）", "成都");
    await chooseOption("媒体入库策略", "全部存为公开图库");
    fireEvent.click(screen.getByRole("switch", { name: "自动创建缺失的行政区与标签字典" }));
    fireEvent.change(screen.getByLabelText("兜底行政区编码（可选）"), {
      target: { value: "  unassigned  " },
    });
    await selectImportFile("manifest.json");

    fireEvent.click(screen.getByRole("button", { name: "发起导入预检" }));

    await screen.findByText("预检任务已提交");
    expect(received).toHaveBeenCalledWith(
      {
        cityCode: "cd",
        mediaPolicy: "ALL_PUBLIC",
        autoCreateDictionaries: "false",
        fallbackDistrictCode: "unassigned",
        dryRun: "true",
      },
      "manifest.json",
    );
  });

  it("服务端拒绝覆盖参数时在错误摘要和对应控件回填 RFC 9457 提示", async () => {
    server.use(
      http.post(bundleUploadPath, () =>
        HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            status: 400,
            detail: "资料包参数无效",
            traceId: "d3eb0fc2-6d4c-48d3-88a1-31e8cfe0e2a9",
            timestamp: "2026-12-13T00:00:00Z",
            fieldErrors: [
              { field: "cityCode", message: "目标城市已停用" },
              { field: "fallbackDistrictCode", message: "兜底行政区不存在" },
              { field: "dryRun", message: "请先预检" },
            ],
          } satisfies components["schemas"]["ApiProblem"],
          {
            status: 400,
            headers: { "Content-Type": "application/problem+json" },
          },
        ),
      ),
    );
    renderImportPanel(40, "catalog-bundle");
    await chooseOption("目标城市覆盖（可选）", "成都");
    await selectImportFile("manifest.json");

    fireEvent.click(screen.getByRole("button", { name: "发起导入预检" }));

    expect(await screen.findByText("资料包参数无效")).toBeDefined();
    expect(
      await screen.findByRole("combobox", {
        name: "目标城市覆盖（可选）",
        description: "目标城市已停用",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("textbox", {
        name: "兜底行政区编码（可选）",
        description: "兜底行政区不存在",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("switch", { name: "仅预检（Dry-Run）", description: "请先预检" }),
    ).toBeDefined();
  });
});
