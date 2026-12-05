import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { selectedOptionText } from "./choose-option";
import { operationsServer } from "./operations-server";
import { job, mediaHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();
it("打开拒绝访问深链时应显式传递布尔筛选与 UTC 半开区间，显示可复制的追踪编号", async () => {
  const requests: URL[] = [];
  const criteria = {
    cityCode: "cd",
    assetId: job.assetId,
    reportId: "a50c2f35-2290-42e1-b575-497a0a49e621",
    actorUserId: "e953ab6f-669d-468e-90bb-9bc14d4b0279",
    action: "READ_CONTENT",
    granted: "false",
    from: "2026-07-01T00:00:00Z",
    to: "2026-07-02T00:00:00Z",
    page: "1",
    size: "10",
  };
  server.use(
    ...mediaHandlers(),
    http.get("*/api/v1/admin/media/audit-logs", ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({
        items: [{ ...criteria, granted: false, traceId: "trace-denied", reason: "超出授权范围" }],
        totalElements: 11,
      });
    }),
  );

  await renderRoute(`/admin/ops/media?tab=audit&${new URLSearchParams(criteria)}`);

  await screen.findByRole("cell", { name: "拒绝访问" });
  expect(selectedOptionText("访问结果")).toBe("拒绝");
  expect(screen.getByRole("button", { name: "复制追踪编号" })).toBeDefined();
  expect(screen.getByText("第 2 / 2 页")).toBeDefined();
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual(criteria);
});
