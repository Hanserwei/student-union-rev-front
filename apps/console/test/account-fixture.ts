import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { vi } from "vitest";
import type { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

export const userId = "c0ff11b1-8810-4bc1-be52-09cb94d3927e";
export const prefix = `/api/v1/admin/incentives/accounts/${userId}`;
export const ledgerEntryId = "a9c187ed-010e-4657-ad65-90f62ff650c2";
export function accountFixture(server: ReturnType<typeof operationsServer>) {
  const reads = vi.fn();
  let balance = 0;
  server.use(
    http.get(`*${prefix}`, () => {
      reads("snapshot");
      return HttpResponse.json({
        availablePoints: balance,
        frozenPoints: 0,
        reputationScore: 0,
        approvedReportCount: 0,
        version: Number(balance > 0),
        userId,
      } satisfies components["schemas"]["AdminAccountSnapshot"]);
    }),
    http.get(`*${prefix}/points-ledger`, () => {
      reads("points");
      return HttpResponse.json({
        items: balance
          ? [
              {
                id: ledgerEntryId,
                description: "人工订正",
                availableBalanceAfter: balance,
                availableDelta: balance,
                frozenBalanceAfter: 0,
                frozenDelta: 0,
              },
            ]
          : [],
        totalElements: Number(balance > 0),
      });
    }),
    http.get(`*${prefix}/reputation-events`, () => {
      reads("reputation");
      return HttpResponse.json({ items: [], totalElements: 0 });
    }),
  );
  return {
    reads,
    book: () => {
      balance = 25;
    },
  };
}
export async function openForm(): Promise<void> {
  await renderRoute(`/admin/incentives/accounts/${userId}`);
  await screen.findByText("暂无积分流水");
  fireEvent.click(screen.getByRole("button", { name: "人工调账" }));
  await screen.findByRole("dialog", { name: "人工调账" });
  fireEvent.change(screen.getByLabelText("调账数额"), { target: { value: "25" } });
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "补记活动积分" } });
}
