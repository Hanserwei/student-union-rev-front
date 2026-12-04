import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { postAdjustment } from "../src/features/incentives/accounts/api/account";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const server = operationsServer();
const userId = "7200fbe3-d0c6-4c16-8f78-872b24722ebe";
const oldBalance = "9007199254740992";
const newBalance = "9007199254740993";
const prefix = `*/api/v1/admin/incentives/accounts/${userId}`;
function payload(text: string, status = 200): Response {
  // 直接提供后端 JSON 字节；测试构造阶段转换为 Number 也会先丢失末位。
  return new HttpResponse(text, { status, headers: { "Content-Type": "application/json" } });
}
it("可用积分超过安全整数时，调增一分的回执和刷新后快照仍显示不同的余额", async () => {
  let balance = oldBalance;
  server.use(
    http.get(prefix, () =>
      payload(
        `{"availablePoints":${balance},"frozenPoints":0,"reputationScore":0,"approvedReportCount":0,"version":1}`,
      ),
    ),
    http.get(`${prefix}/points-ledger`, () => HttpResponse.json({ items: [], totalElements: 0 })),
    http.get(`${prefix}/reputation-events`, () =>
      HttpResponse.json({ items: [], totalElements: 0 }),
    ),
    http.post(`${prefix}/adjustments`, () => {
      balance = newBalance;
      return payload(
        `{"amount":1,"balanceBefore":${oldBalance},"balanceAfter":${newBalance},"kind":"POINTS","direction":"CREDIT","ledgerEntryId":"82ba5990-ac8c-4f24-b2c9-d969ced5db06"}`,
        201,
      );
    }),
  );
  await renderRoute(`/admin/incentives/accounts/${userId}`);
  await screen.findByText(oldBalance);
  fireEvent.click(screen.getByRole("button", { name: "人工调账" }));
  const dialog = within(await screen.findByRole("dialog", { name: "人工调账" }));
  fireEvent.change(dialog.getByLabelText("调账数额"), { target: { value: "1" } });
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "补记一分" } });
  fireEvent.click(dialog.getByRole("button", { name: "确认调账" }));

  expect(
    await screen.findByText(new RegExp(`变动前 ${oldBalance} → 变动后 ${newBalance}`)),
  ).toBeDefined();
  expect(await screen.findByText(newBalance)).toBeDefined();
});
it("双流水分页保留每行的超大正负变动和结余", async () => {
  server.use(
    http.get(prefix, () =>
      HttpResponse.json({
        availablePoints: 0,
        frozenPoints: 0,
        reputationScore: 0,
        approvedReportCount: 0,
        version: 1,
      }),
    ),
    http.get(`${prefix}/points-ledger`, () =>
      payload(
        `{"items":[{"id":"points","availableDelta":-${newBalance},"availableBalanceAfter":${oldBalance},"frozenDelta":1,"frozenBalanceAfter":${newBalance}}],"totalElements":1}`,
      ),
    ),
    http.get(`${prefix}/reputation-events`, () =>
      payload(
        `{"items":[{"id":"rep","delta":-${newBalance},"balanceAfter":${newBalance}}],"totalElements":1}`,
      ),
    ),
  );
  await renderRoute(`/admin/incentives/accounts/${userId}`);
  const points = within(await screen.findByRole("row", { name: /points/ }));
  expect(points.getByRole("cell", { name: `-${newBalance}` })).toBeDefined();
  expect(points.getByRole("cell", { name: oldBalance })).toBeDefined();
  expect(points.getByRole("cell", { name: newBalance })).toBeDefined();
  fireEvent.click(screen.getByRole("tab", { name: "信誉事件流水" }));

  const rep = within(await screen.findByRole("row", { name: /rep/ }));
  expect(rep.getByRole("cell", { name: `-${newBalance}` })).toBeDefined();
  expect(rep.getByRole("cell", { name: newBalance })).toBeDefined();
});

it("调账提交 int64 上限时发送精确的 JSON 数字并保留理由中的引号", async () => {
  const maximum = "9223372036854775807";
  const reason = '据单据“甲”核对 "补记"';
  let wire = "";
  server.use(
    http.post(`${prefix}/adjustments`, async ({ request }) => {
      wire = await request.text();
      return payload(`{"amount":${maximum},"balanceBefore":0,"balanceAfter":${maximum}}`, 201);
    }),
  );
  const receipt = await postAdjustment(userId, {
    idempotencyKey: "3c917f99-9a2d-4427-88da-7c70ed3cd6c7",
    kind: "POINTS",
    direction: "CREDIT",
    amount: maximum,
    reason,
  });

  expect(wire).toMatch(/"amount"\s*:\s*9223372036854775807\s*[,}]/);
  expect(JSON.parse(wire)).toMatchObject({ reason });
  expect(receipt).toMatchObject({ amount: maximum, balanceBefore: 0, balanceAfter: maximum });
});
