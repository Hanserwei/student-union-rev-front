import type { components } from "@student-union/api-client";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { reportId, reviewServer } from "./review-fixture";

const server = reviewServer();

const secondReportId = "44444444-4444-4444-8444-444444444444";

const pendingItem: components["schemas"]["ReviewQueueItem"] = {
  reportId,
  displayCode: "BJ-1",
  stageName: "清风",
  excerpt: "待审核报告一",
  reviewStatus: "PENDING_REVIEW",
  complianceStatus: "PENDING",
  evidenceCount: 1,
  anonymous: false,
  guestSubmission: false,
  pinned: false,
  version: 7,
};

const approvedItem: components["schemas"]["ReviewQueueItem"] = {
  reportId: secondReportId,
  displayCode: "BJ-2",
  stageName: "明月",
  excerpt: "已通过报告二",
  reviewStatus: "APPROVED",
  complianceStatus: "VERIFIED",
  evidenceCount: 0,
  anonymous: false,
  guestSubmission: false,
  pinned: false,
  version: 3,
};

function setupQueueHandlers(items: components["schemas"]["ReviewQueueItem"][]) {
  server.use(
    http.get("*/api/v1/review/reports", () =>
      HttpResponse.json({
        items,
        totalElements: items.length,
      } satisfies components["schemas"]["PageResultReviewQueueItem"]),
    ),
    http.get("*/api/v1/review/reports/stats", () =>
      HttpResponse.json({
        approvedTodayCount: 1,
        pendingCount: items.filter((item) => item.reviewStatus === "PENDING_REVIEW").length,
        pendingWithEvidenceCount: 1,
        revokedCount: 0,
      } satisfies components["schemas"]["ReviewStats"]),
    ),
  );
}

it("报告审核队列仅允许勾选待审行、不存在批量通过入口，且批量驳回携带 X-City-Code 并刷新队列", async () => {
  let queueItems: components["schemas"]["ReviewQueueItem"][] = [pendingItem, approvedItem];
  let capturedCity: string | null = null;
  let capturedBody: unknown;

  server.use(
    http.get("*/api/v1/review/reports", () =>
      HttpResponse.json({
        items: queueItems,
        totalElements: queueItems.length,
      } satisfies components["schemas"]["PageResultReviewQueueItem"]),
    ),
    http.get("*/api/v1/review/reports/stats", () =>
      HttpResponse.json({
        approvedTodayCount: 1,
        pendingCount: queueItems.filter((item) => item.reviewStatus === "PENDING_REVIEW").length,
        pendingWithEvidenceCount: 0,
        revokedCount: 0,
      } satisfies components["schemas"]["ReviewStats"]),
    ),
    http.post("*/api/v1/review/reports/batch-reject", async ({ request }) => {
      capturedCity = request.headers.get("X-City-Code");
      capturedBody = await request.json();
      queueItems = [approvedItem];
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: reportId, status: "SUCCEEDED", version: 8 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/review/reports?reviewCity=bj&reviewStatus=ALL");
  await screen.findByText("待审核报告一");

  const checkboxes = screen.getAllByRole("checkbox");
  // 待审行允许勾选，已通过行必须禁用勾选。
  expect(checkboxes[1]).toHaveProperty("disabled", false);
  expect(checkboxes[2]).toHaveProperty("disabled", true);

  fireEvent.click(checkboxes[1] as HTMLElement);
  const actionBar = within(screen.getByRole("region", { name: "批量操作栏" }));
  expect(actionBar.getByRole("button", { name: "批量驳回" })).toBeDefined();
  // 合规红线：严禁存在批量通过或批量核验按钮。
  expect(actionBar.queryByRole("button", { name: /通过|核验/ })).toBeNull();

  fireEvent.click(actionBar.getByRole("button", { name: "批量驳回" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("操作理由"), {
    target: { value: "内容不完整，请补充凭证" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "确认批量驳回报告" }));

  await waitFor(() =>
    expect(capturedBody).toEqual({
      reason: "内容不完整，请补充凭证",
      items: [{ id: reportId, expectedVersion: 7 }],
    }),
  );
  expect(capturedCity).toBe("bj");
  await waitFor(() => expect(screen.queryByText("待审核报告一")).toBeNull());
});

it("报告批量驳回遇到 403 无城市授权时应明确提示权限不足", async () => {
  setupQueueHandlers([pendingItem]);
  server.use(
    http.post("*/api/v1/review/reports/batch-reject", () =>
      HttpResponse.json(
        {
          code: "FORBIDDEN",
          detail: "无权操作该城市",
          instance: "/api/v1/review/reports/batch-reject",
        },
        { status: 403, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );

  await renderRoute("/review/reports?reviewCity=bj");
  await screen.findByText("待审核报告一");

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量驳回" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "重复提交" } });
  fireEvent.click(dialog.getByRole("button", { name: "确认批量驳回报告" }));

  expect(await dialog.findByText("当前账号没有该城市的审核权限。")).toBeDefined();
});

it("队列刷新发现已选报告已获审批时自动移出批量驳回", async () => {
  setupQueueHandlers([pendingItem]);
  const router = await renderRoute("/review/reports?reviewCity=bj&reviewStatus=ALL");
  const row = await screen.findByRole("row", { name: /待审核报告一/ });
  fireEvent.click(within(row).getByRole("checkbox"));
  expect(screen.getByRole("button", { name: "批量驳回" })).toBeDefined();

  setupQueueHandlers([{ ...pendingItem, reviewStatus: "APPROVED", version: 8 }]);
  await act(() =>
    router.options.context.queryClient.invalidateQueries({
      queryKey: ["console", "review", "bj", "reports"],
    }),
  );

  await waitFor(() => expect(within(row).getByRole("checkbox")).toHaveProperty("disabled", true));
  expect(screen.queryByRole("button", { name: "批量驳回" })).toBeNull();
});

it("打开批量驳回弹窗后切换队列会关闭原队列的待确认操作", async () => {
  setupQueueHandlers([pendingItem]);
  const router = await renderRoute("/review/reports?reviewCity=bj");
  const row = await screen.findByRole("row", { name: /待审核报告一/ });
  fireEvent.click(within(row).getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "批量驳回" }));
  expect(await screen.findByRole("dialog")).toBeDefined();

  await act(() =>
    router.navigate({ to: "/review/reports", search: { reviewCity: "bj", reviewStatus: "ALL" } }),
  );

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.queryByRole("button", { name: "批量驳回" })).toBeNull();
});
