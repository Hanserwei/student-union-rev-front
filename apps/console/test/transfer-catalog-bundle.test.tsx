import { Blob, File } from "node:buffer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransferImportPanel, type TransferJob } from "../src/features/transfer";
import { operationsServer } from "./operations-server";

const server = operationsServer();
const uploadPath = "*/api/v1/admin/data-transfer/jobs/imports/catalog-bundle";

beforeEach(async () => {
  // 使用与 Node fetch 一致的附件实现，MSW 可以据此验证真实 multipart 正文。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});

afterEach(() => vi.unstubAllGlobals());

function choose(name: string): void {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App>
        <TransferImportPanel defaultDataset="catalog-bundle" />
      </App>
    </QueryClientProvider>,
  );
  const input = screen.getByLabelText("导入文件", { selector: "input" });
  fireEvent.change(input, { target: { files: [new File(["sample"], name)] } });
}

describe("车库资料包导入", () => {
  it("默认预检通过后可用原 ZIP 正式导入，不传发言批写策略或城市头", async () => {
    const requests: unknown[] = [];
    const job: TransferJob = {
      id: "74b369de-74b4-45a9-8b8d-dc30b338e71b",
      direction: "IMPORT",
      dataset: "catalog-bundle",
      status: "SUCCEEDED",
      format: "ZIP",
      processedRows: 5,
      failedRows: 0,
      version: 2,
      fileSizeBytes: 10,
      resultAvailable: false,
      errorsAvailable: false,
      params: { options: { dryRun: "true" } },
    };
    server.use(
      http.post(uploadPath, async ({ request }) => {
        const file = (await request.formData()).get("file");
        const query = Object.fromEntries(new URL(request.url).searchParams);
        requests.push({
          name: file && typeof file !== "string" ? file.name : "",
          query,
          csrf: request.headers.get("X-XSRF-TOKEN"),
          city: request.headers.get("X-City-Code"),
        });
        return HttpResponse.json({ ...job, params: { options: query } }, { status: 202 });
      }),
      http.get("*/api/v1/admin/data-transfer/jobs/:id", () => HttpResponse.json(job)),
    );

    choose("catalog.zip");
    await screen.findByText(/已选文件：catalog.zip/);
    fireEvent.click(screen.getByRole("button", { name: "发起预检" }));
    expect(await screen.findByText("通过预检")).toBeDefined();
    fireEvent.click(screen.getByRole("switch", { name: "只预检，不写入数据" }));
    fireEvent.click(screen.getByRole("button", { name: "导入为待核验草稿" }));

    await waitFor(() =>
      expect(requests).toEqual(
        ["true", "false"].map((dryRun) => ({
          name: "catalog.zip",
          query: { dryRun },
          csrf: "console-test",
          city: null,
        })),
      ),
    );
  });

  it("提供 JSON 清单模板，选择 CSV 时阻止提交", async () => {
    choose("wrong.csv");

    expect(await screen.findByText("车库资料包仅支持 .zip 或 .json 格式。")).toBeDefined();
    expect(screen.getByRole("link", { name: "下载清单模板" }).getAttribute("href")).toBe(
      "/api/v1/admin/data-transfer/templates/catalog-bundle",
    );
    expect(screen.getByRole("button", { name: "发起预检" })).toHaveProperty("disabled", true);
  });
});
