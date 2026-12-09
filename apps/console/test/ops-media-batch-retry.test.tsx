import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { operationsServer } from "./operations-server";
import { job, mediaHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();

const secondFailedJob: components["schemas"]["MediaJobSummary"] = {
  ...job,
  jobId: "8b6fe832-1111-44d7-a6a1-121298918ffd",
  assetId: "491eb73f-f8ef-474a-a7cd-69bebcbf5420",
  cityCode: "bj",
  jobType: "CLEANUP",
};

const processingJob: components["schemas"]["MediaJobSummary"] = {
  ...job,
  jobId: "9c7aa943-2222-44d7-a6a1-121298918ffe",
  status: "PROCESSING",
};

const purgedFailedJob: components["schemas"]["MediaJobSummary"] = {
  ...job,
  jobId: "ad8bb054-3333-44d7-a6a1-121298918fff",
  status: "FAILED",
  purgedAt: "2026-07-15T00:00:00Z",
};

it("仅 FAILED 且未销毁的任务允许勾选，其余任务禁用勾选框并附带原因提示", async () => {
  server.use(...mediaHandlers([job, processingJob, purgedFailedJob]));

  await renderRoute("/admin/ops/media");

  const failedRow = await screen.findByRole("row", { name: new RegExp(job.jobId) });
  const processingRow = screen.getByRole("row", { name: new RegExp(processingJob.jobId ?? "") });
  const purgedRow = screen.getByRole("row", { name: new RegExp(purgedFailedJob.jobId ?? "") });

  expect(within(failedRow).getByRole("checkbox")).toHaveProperty("disabled", false);

  const processingCheckbox = within(processingRow).getByRole("checkbox");
  expect(processingCheckbox).toHaveProperty("disabled", true);
  expect(processingCheckbox.getAttribute("aria-label")).toContain("FAILED");

  const purgedCheckbox = within(purgedRow).getByRole("checkbox");
  expect(purgedCheckbox).toHaveProperty("disabled", true);
  expect(purgedCheckbox.getAttribute("aria-label")).toContain("销毁");
});

it("批量重试失败任务部分成功时应展示失败明细、保留失败项勾选并刷新任务表与统计卡片", async () => {
  let statsReads = 0;
  let jobReads = 0;
  let failedCount = 2;
  let requestBody: unknown;
  let currentRows: components["schemas"]["MediaJobSummary"][] = [job, secondFailedJob];

  server.use(...mediaHandlers());
  server.use(
    http.get("*/api/v1/admin/media/stats", () => {
      statsReads += 1;
      return HttpResponse.json({
        failedJobCount: failedCount,
        processingJobCount: 0,
        pendingJobCount: failedCount === 1 ? 1 : 0,
        expiredPendingPurgeCount: 1,
        orphanPendingPurgeCount: 2,
        deniedAccessLast24hCount: 1,
      } satisfies components["schemas"]["MediaOpsStats"]);
    }),
    http.get("*/api/v1/admin/media/jobs", () => {
      jobReads += 1;
      return HttpResponse.json({
        items: currentRows,
        totalElements: currentRows.length,
      } satisfies components["schemas"]["PageResultMediaJobSummary"]);
    }),
    http.post("*/api/v1/admin/media/jobs/batch-retry", async ({ request }) => {
      requestBody = await request.json();
      failedCount = 1;
      currentRows = [{ ...job, status: "PENDING", attempts: 0 }, secondFailedJob];
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: job.jobId, status: "SUCCEEDED" },
          {
            id: secondFailedJob.jobId ?? "",
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "资产保留期已过，无法重试",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/ops/media");
  const firstRow = await screen.findByRole("row", { name: new RegExp(job.jobId) });
  const secondRow = screen.getByRole("row", { name: new RegExp(secondFailedJob.jobId ?? "") });
  const initialStatsReads = statsReads;
  const initialJobReads = jobReads;

  fireEvent.click(within(firstRow).getByRole("checkbox"));
  fireEvent.click(within(secondRow).getByRole("checkbox"));
  expect(screen.getByText("已选 2 项")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "批量重试所选任务（2）" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  expect(reasonDialog.getByRole("button", { name: "确认批量重试所选任务" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), {
    target: { value: "  转码节点已恢复  " },
  });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量重试所选任务" }));

  await waitFor(() =>
    expect(requestBody).toEqual({
      reason: "转码节点已恢复",
      jobIds: [job.jobId, secondFailedJob.jobId],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量重试所选任务结果")).toBeDefined();
  expect(resultDialog.getByText("资产保留期已过，无法重试")).toBeDefined();

  await waitFor(() => expect(statsReads).toBeGreaterThan(initialStatsReads));
  await waitFor(() => expect(jobReads).toBeGreaterThan(initialJobReads));

  fireEvent.click(resultDialog.getByRole("button", { name: "关闭并刷新列表" }));
  await waitFor(() => expect(screen.getByText("已选 1 项")).toBeDefined());
});
