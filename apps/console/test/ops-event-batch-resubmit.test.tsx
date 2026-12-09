import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { operationsServer } from "./operations-server";
import { eventHandlers, publication } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();

const secondPublication: components["schemas"]["PublicationMetadata"] = {
  ...publication,
  id: "37853db6-80d3-4e64-93b4-e5d920ed4541",
  eventType: "ListingPublished",
  listenerId: "search.indexer",
  status: "PUBLISHED",
};

const processingPublication: components["schemas"]["PublicationMetadata"] = {
  ...publication,
  id: "48964ec7-91e4-4f75-a4c5-f6ea31fe5652",
  status: "PROCESSING",
};

const resubmittedPublication: components["schemas"]["PublicationMetadata"] = {
  ...publication,
  id: "59a75fd8-a2f5-4086-b5d6-07fb420f6763",
  status: "RESUBMITTED",
};

it("保留顶部全站批量重投，并对 PROCESSING 与 RESUBMITTED 投递禁用精准勾选框", async () => {
  server.use(
    ...eventHandlers([
      publication,
      secondPublication,
      processingPublication,
      resubmittedPublication,
    ]),
  );

  await renderRoute("/admin/ops/events");

  expect(await screen.findByRole("button", { name: "批量重投失败事件" })).toBeDefined();

  const failedRow = await screen.findByRole("row", { name: new RegExp(publication.id) });
  const publishedRow = screen.getByRole("row", { name: new RegExp(secondPublication.id ?? "") });
  const processingRow = screen.getByRole("row", {
    name: new RegExp(processingPublication.id ?? ""),
  });
  const resubmittedRow = screen.getByRole("row", {
    name: new RegExp(resubmittedPublication.id ?? ""),
  });

  expect(within(failedRow).getByRole("checkbox")).toHaveProperty("disabled", false);
  expect(within(publishedRow).getByRole("checkbox")).toHaveProperty("disabled", false);

  const processingCheckbox = within(processingRow).getByRole("checkbox");
  expect(processingCheckbox).toHaveProperty("disabled", true);
  expect(processingCheckbox.getAttribute("aria-label")).toContain("处理");

  const resubmittedCheckbox = within(resubmittedRow).getByRole("checkbox");
  expect(resubmittedCheckbox).toHaveProperty("disabled", true);
  expect(resubmittedCheckbox.getAttribute("aria-label")).toContain("重投");
});

it("精准批量重投部分冲突时应展示 409 冲突明细并刷新未完成投递与统计卡片", async () => {
  let statsReads = 0;
  let listReads = 0;
  let requestBody: unknown;
  let currentRows: components["schemas"]["PublicationMetadata"][] = [
    publication,
    secondPublication,
  ];

  server.use(...eventHandlers());
  server.use(
    http.get("*/api/v1/admin/system/events/stats", () => {
      statsReads += 1;
      return HttpResponse.json({
        incompleteCount: currentRows.length,
        failedCount: 1,
        processingCount: 0,
        stalePublishedCount: 1,
        completedLast24hCount: 401,
      } satisfies components["schemas"]["PublicationStats"]);
    }),
    http.get("*/api/v1/admin/system/events/incomplete", () => {
      listReads += 1;
      return HttpResponse.json({
        items: currentRows,
        totalElements: currentRows.length,
      } satisfies components["schemas"]["PageResultPublicationMetadata"]);
    }),
    http.post("*/api/v1/admin/system/events/batch-resubmit", async ({ request }) => {
      requestBody = await request.json();
      currentRows = [{ ...publication, status: "RESUBMITTED" }, secondPublication];
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: publication.id, status: "SUCCEEDED" },
          {
            id: secondPublication.id ?? "",
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "监听器正在处理该事件，请稍后刷新核对",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/ops/events");
  const firstRow = await screen.findByRole("row", { name: new RegExp(publication.id) });
  const secondRow = screen.getByRole("row", { name: new RegExp(secondPublication.id ?? "") });
  const initialStatsReads = statsReads;
  const initialListReads = listReads;

  fireEvent.click(within(firstRow).getByRole("checkbox"));
  fireEvent.click(within(secondRow).getByRole("checkbox"));
  expect(screen.getByText("已选 2 项")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "批量重投所选事件（2）" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), {
    target: { value: "监听器已修复并恢复消费" },
  });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量重投所选事件" }));

  await waitFor(() =>
    expect(requestBody).toEqual({
      reason: "监听器已修复并恢复消费",
      publicationIds: [publication.id, secondPublication.id],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量重投所选事件结果")).toBeDefined();
  expect(resultDialog.getByText("冲突")).toBeDefined();
  expect(resultDialog.getByText("监听器正在处理该事件，请稍后刷新核对")).toBeDefined();

  await waitFor(() => expect(statsReads).toBeGreaterThan(initialStatsReads));
  await waitFor(() => expect(listReads).toBeGreaterThan(initialListReads));

  fireEvent.click(resultDialog.getByRole("button", { name: "关闭并刷新列表" }));
  await waitFor(() => expect(screen.getByText("已选 1 项")).toBeDefined());
});
