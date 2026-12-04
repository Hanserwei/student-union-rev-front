import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { accountFixture, ledgerEntryId, openForm, prefix, userId } from "./account-fixture";
import { operationsServer } from "./operations-server";

const server = operationsServer();
it("已入账后响应丢失，原表单重试复用同一个 UUID，回执刷新快照和双流水", async () => {
  const { reads, book } = accountFixture(server);
  const requests = vi.fn();
  server.use(
    http.post(`*${prefix}/adjustments`, async ({ request }) => {
      requests(await request.json());
      if (requests.mock.calls.length === 1) {
        book();
        return HttpResponse.error();
      }
      return HttpResponse.json(
        {
          ledgerEntryId,
          userId,
          kind: "POINTS",
          direction: "CREDIT",
          amount: 25,
          balanceBefore: 0,
          balanceAfter: 25,
        } satisfies components["schemas"]["AdjustmentReceipt"],
        { status: 201 },
      );
    }),
  );
  await openForm();
  const key = screen.getByLabelText("幂等键").textContent;
  expect(key).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i);
  fireEvent.click(screen.getByRole("button", { name: "确认调账" }));
  fireEvent.click(await screen.findByRole("button", { name: "重试调账" }));
  await waitFor(() => expect(requests).toHaveBeenCalledTimes(2));
  expect(requests.mock.calls[1]).toEqual(requests.mock.calls[0]);
  expect(requests).toHaveBeenLastCalledWith({
    kind: "POINTS",
    direction: "CREDIT",
    amount: 25,
    reason: "补记活动积分",
    idempotencyKey: key,
  });
  const receipt = within(await screen.findByRole("status"));
  expect(receipt.getByText(ledgerEntryId)).toBeDefined();
  expect(receipt.getByText(/变动前 0 → 变动后 25/)).toBeDefined();
  expect(await screen.findByRole("cell", { name: "人工订正" })).toBeDefined();
  await waitFor(() =>
    expect(reads.mock.calls.flat().sort()).toEqual([
      "points",
      "points",
      "reputation",
      "reputation",
      "snapshot",
      "snapshot",
    ]),
  );
});
it("同键异义冲突保留业务提示，明确新建一笔调账才更换表单键", async () => {
  accountFixture(server);
  server.use(
    http.post(`*${prefix}/adjustments`, () =>
      HttpResponse.json(
        { code: "CONFLICT", detail: "该幂等键已用于另一笔调账" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await openForm();
  const key = screen.getByLabelText("幂等键").textContent;
  fireEvent.click(screen.getByRole("button", { name: "确认调账" }));
  expect(await screen.findByText("该幂等键已用于另一笔调账")).toBeDefined();
  expect(screen.getByLabelText("幂等键").textContent).toBe(key);
  fireEvent.click(screen.getByRole("button", { name: "新建一笔调账" }));
  expect(screen.getByLabelText("幂等键").textContent).not.toBe(key);
  expect(screen.getByLabelText("调账数额")).toHaveProperty("value", "");
});

it("回执丢失后修正理由或改回原数额时重用原键，更改资金指令时先显示新键", async () => {
  accountFixture(server);
  const writes = vi.fn();
  server.use(
    http.post(`*${prefix}/adjustments`, async ({ request }) => {
      writes(await request.json());
      return HttpResponse.error();
    }),
  );
  await openForm();
  const original = screen.getByLabelText("幂等键").textContent;
  fireEvent.click(screen.getByRole("button", { name: "确认调账" }));
  await screen.findByRole("button", { name: "重试调账" });
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "修正活动名称" } });
  expect(screen.getByLabelText("幂等键").textContent).toBe(original);
  fireEvent.click(screen.getByRole("button", { name: "重试调账" }));
  await screen.findByRole("button", { name: "重试调账" });
  expect(writes).toHaveBeenLastCalledWith(
    expect.objectContaining({ reason: "修正活动名称", idempotencyKey: original }),
  );
  fireEvent.change(screen.getByLabelText("调账数额"), { target: { value: "30" } });
  const changed = screen.getByLabelText("幂等键").textContent;
  expect(changed).not.toBe(original);
  fireEvent.click(screen.getByRole("button", { name: "确认调账" }));
  await screen.findByRole("button", { name: "重试调账" });
  expect(writes).toHaveBeenLastCalledWith(
    expect.objectContaining({ amount: 30, idempotencyKey: changed }),
  );
  fireEvent.change(screen.getByLabelText("调账数额"), { target: { value: "25" } });
  expect(screen.getByLabelText("幂等键").textContent).toBe(original);
});
