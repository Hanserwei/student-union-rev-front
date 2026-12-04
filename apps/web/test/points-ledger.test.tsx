import { formatLocal } from "@student-union/domain";
import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { memberAssets, pointEntry } from "./fixtures/incentive-assets";
import { renderRoute } from "./render-route";

const server = identityServer();
beforeEach(() => {
  server.use(
    http.get("*/api/v1/me/incentives/summary", () => HttpResponse.json(memberAssets)),
    http.get("*/api/v1/me/incentives/points-ledger", ({ request }) => {
      const params = new URL(request.url).searchParams;
      return HttpResponse.json({
        totalElements: 2,
        items:
          params.get("page") === "1" && params.get("size") === "1"
            ? [
                {
                  ...pointEntry,
                  description: "参拍退款",
                  availableDelta: 5,
                  frozenDelta: -5,
                  availableBalanceAfter: 125,
                  frozenBalanceAfter: 25,
                },
              ]
            : [pointEntry],
      });
    }),
  );
});

it("参拍扣减可用余额时展示冻结变动和交易后双余额", async () => {
  await renderRoute("/me/points?size=1");

  const ledger = within(await screen.findByRole("list", { name: "积分流水" }));
  for (const label of [
    "参拍冻结",
    "-5",
    "冻结 +5",
    "变动后余额 · 可用 120 / 冻结 30",
    formatLocal(pointEntry.occurredAt),
  ]) {
    expect(ledger.getByText(label)).toBeDefined();
  }
  const balances = within(await screen.findByLabelText("当前余额"));
  expect(balances.getByText("120")).toBeDefined();
  expect(balances.getByText("30")).toBeDefined();
});

it("翻页时应更新 URL 并展示下一页积分返还与释放", async () => {
  const router = await renderRoute("/me/points?size=1");

  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));

  expect(await screen.findByText("参拍退款")).toBeDefined();
  expect(router.state.location.search).toMatchObject({ page: 1, size: 1 });
  expect(screen.getByText("+5")).toBeDefined();
  expect(screen.getByText("释放 -5")).toBeDefined();
});
