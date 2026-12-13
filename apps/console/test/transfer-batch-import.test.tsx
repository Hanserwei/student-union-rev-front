import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { type TransferJob, transferKeys } from "../src/features/transfer";
import { catalogKeys } from "../src/lib/catalog-keys";
import { catalogServer } from "./catalog-fixtures";
import { deferred } from "./deferred";
import { bundleUploadPath, makeBundleJob } from "./transfer-fixture";
import { renderImportPanel, selectImportFiles, useTransferFiles } from "./transfer-import-fixture";

const server = catalogServer();
useTransferFiles();

const order = ["part-1.zip", "part-2.zip", "part-10.zip"];

function selectParts(): Promise<void> {
  return selectImportFiles(
    ["part-10.zip", "part-2.zip", "part-1.zip"].map((name) => new File([name], name)),
  );
}

it("同时选择三个 ZIP 时按自然序逐个等待回执，预检后可用同一批原件正式导入", async () => {
  const first = deferred();
  const jobs = new Map<string, TransferJob>();
  const requests: string[] = [];
  let inFlight = 0;
  let peak = 0;
  server.use(
    http.post(bundleUploadPath, async ({ request }) => {
      peak = Math.max(peak, ++inFlight);
      const file = (await request.formData()).get("file");
      const dryRun = new URL(request.url).searchParams.get("dryRun") ?? "";
      const id = crypto.randomUUID();
      requests.push(
        [
          dryRun,
          file && typeof file !== "string" && file.name,
          request.headers.get("X-XSRF-TOKEN"),
        ].join("/"),
      );
      if (requests.length === 1) await first.promise;
      const job = makeBundleJob({ id, params: { options: { dryRun } } });
      jobs.set(id, job);
      inFlight--;
      return HttpResponse.json(job, { status: 202 });
    }),
    http.get("*/api/v1/admin/data-transfer/jobs/:id", ({ params }) =>
      HttpResponse.json(jobs.get(String(params.id))),
    ),
  );
  const client = renderImportPanel(40, "catalog-bundle");
  client.setQueryData(transferKeys.lists, []);
  client.setQueryData(catalogKeys.listings, []);
  await selectParts();

  fireEvent.click(screen.getByRole("button", { name: "发起导入预检" }));
  await waitFor(() => expect(requests).toHaveLength(1));
  const files = within(screen.getByRole("list", { name: "已选文件" }));
  expect(files.getByText("上传中")).toBeDefined();
  expect(files.getAllByText("待上传")).toHaveLength(2);
  first.resolve();

  expect(await screen.findByText("已提交 3 / 3 个文件")).toBeDefined();
  expect(files.getAllByText("已入队")).toHaveLength(3);
  expect(screen.getByText(/共 3 个任务.*已完成 3.*失败 0/)).toBeDefined();
  expect(client.getQueryState(transferKeys.lists)?.isInvalidated).toBe(true);
  expect(client.getQueryState(catalogKeys.listings)?.isInvalidated).toBe(false);
  fireEvent.click(screen.getByRole("switch", { name: /仅预检/ }));
  expect(files.getAllByText("待上传")).toHaveLength(3);
  fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));

  await screen.findByText("批量导入进度");
  await waitFor(() => expect(screen.queryByRole("list", { name: "已选文件" })).toBeNull());
  expect(
    within(screen.getByRole("list", { name: "本批任务" })).getAllByRole("listitem"),
  ).toHaveLength(3);
  expect(requests).toEqual(
    ["true", "false"].flatMap((dryRun) => order.map((name) => `${dryRun}/${name}/console-test`)),
  );
  expect(peak).toBe(1);
  expect(client.getQueryState(catalogKeys.listings)?.isInvalidated).toBe(true);
});

it("批量任务中任一分包写入后刷新档案与字典，并按分包提供错误回执", async () => {
  const jobs = new Map<string, TransferJob>();
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.pathname);
  });
  let finish = false;
  let processedId = "";
  server.use(
    http.post(bundleUploadPath, () => {
      const id = crypto.randomUUID();
      if (jobs.size === 1) processedId = id;
      const job = makeBundleJob({ id, status: "RUNNING", processedRows: 0 });
      jobs.set(id, job);
      return HttpResponse.json(job, { status: 202 });
    }),
    http.get("*/api/v1/admin/data-transfer/jobs/:id", ({ params }) => {
      const id = String(params.id);
      return HttpResponse.json(
        finish && id === processedId
          ? makeBundleJob({
              id,
              status: "FAILED",
              processedRows: 7,
              failedRows: 2,
              errorsAvailable: true,
            })
          : jobs.get(id),
      );
    }),
  );
  const client = renderImportPanel(80, "catalog-bundle");
  for (const key of Object.values(catalogKeys)) client.setQueryData(key, []);
  await selectParts();
  fireEvent.click(screen.getByRole("switch", { name: /仅预检/ }));
  fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));

  await screen.findByText(/共 3 个任务.*运行中 3/);
  expect(client.getQueryState(catalogKeys.regions)?.isInvalidated).toBe(false);
  finish = true;
  await screen.findByText(/共 3 个任务.*运行中 2.*失败 1/);

  expect(screen.getByText("已处理 7 行")).toBeDefined();
  expect(screen.getByText("失败 2")).toBeDefined();
  expect(screen.getByText("累计失败 2 行")).toBeDefined();
  for (const key of Object.values(catalogKeys)) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }
  fireEvent.click(screen.getByRole("button", { name: "下载错误回执" }));
  await waitFor(() =>
    expect(downloads).toEqual([`/api/v1/admin/data-transfer/jobs/${processedId}/errors`]),
  );
});
