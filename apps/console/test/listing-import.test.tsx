import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { transferKeys } from "../src/features/transfer";
import { catalogKeys } from "../src/lib/catalog-keys";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { renderRoute } from "./render-route";
import { BUNDLE_JOB_ID, bundleUploadPath, makeBundleJob } from "./transfer-fixture";
import { selectImportFile, useTransferFiles } from "./transfer-import-fixture";

const server = catalogServer();
useTransferFiles();

it("车库档案的批量导入直接打开任务中心并预设资料包，城市筛选不覆盖清单", async () => {
  await renderRoute("/admin/listings?cityCode=cd");

  fireEvent.click(await screen.findByRole("button", { name: "批量导入" }));

  const drawer = within(await screen.findByRole("dialog", { name: "导入导出任务中心" }));
  expect(drawer.getByRole("tab", { name: "发起异步导入", selected: true })).toBeDefined();
  expect(drawer.getByText("车库档案资料包 (catalog-bundle)")).toBeDefined();
  expect(await drawer.findByText("使用 manifest.json 中的 cityCode")).toBeDefined();
  expect(drawer.getByRole("switch", { name: /仅预检/, checked: true })).toBeDefined();
  expect(drawer.getByRole("button", { name: "下载标准模板" })).toBeDefined();
});

it("正式任务取消前已有成功写入时只刷新一次车库列表、统计和字典", async () => {
  let listReads = 0;
  let statsReads = 0;
  let version = 3;
  server.use(
    http.get("*/api/v1/admin/listings", () => {
      listReads++;
      return HttpResponse.json({
        items: listReads > 1 ? [listingFixture] : [],
        totalElements: listReads > 1 ? 1 : 0,
      });
    }),
    http.get("*/api/v1/admin/listings/stats", () => {
      statsReads++;
      return HttpResponse.json({
        totalListings: statsReads > 1 ? 1 : 0,
        pendingComplianceListings: statsReads > 1 ? 1 : 0,
      });
    }),
    http.post(bundleUploadPath, () =>
      HttpResponse.json(makeBundleJob({ status: "RUNNING" }), { status: 202 }),
    ),
    http.get("*/api/v1/admin/data-transfer/jobs/:id", () =>
      HttpResponse.json(makeBundleJob({ status: "CANCELLED", failedRows: 4, version })),
    ),
  );
  const router = await renderRoute("/admin/listings");
  const client = router.options.context.queryClient;
  const districts = [...catalogKeys.regions, "districts", "cd"];
  client.setQueryData(districts, []);
  client.setQueryData(catalogKeys.tagGroups, []);
  await screen.findByText("没有符合条件的档案");
  fireEvent.click(screen.getByRole("button", { name: "批量导入" }));
  await selectImportFile("catalog.zip");
  fireEvent.click(screen.getByRole("switch", { name: /仅预检/ }));

  fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));

  expect(await screen.findByText("已取消")).toBeDefined();
  expect(await screen.findByText(listingFixture.stageName)).toBeDefined();
  await waitFor(() => expect(statsReads).toBe(2));
  expect(client.getQueryState(districts)?.isInvalidated).toBe(true);
  expect(client.getQueryState(catalogKeys.tagGroups)?.isInvalidated).toBe(true);

  version++;
  await client.refetchQueries({ queryKey: transferKeys.job(BUNDLE_JOB_ID) });
  await waitFor(() =>
    expect(client.getQueryData(transferKeys.job(BUNDLE_JOB_ID))).toMatchObject({ version }),
  );
  expect([listReads, statsReads]).toEqual([2, 2]);
});
