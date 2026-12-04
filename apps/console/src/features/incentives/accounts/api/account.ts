import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../../lib/clients";
import {
  type DisplayTotals,
  readExactLedgerPage,
  readExactTotals,
} from "../../../../lib/exact-totals";

import { adjustmentForm } from "../schema";

type Schema = components["schemas"];
type Adjustment = Schema["AdjustmentRequest"];
export type DraftAdjustment = Omit<Adjustment, "amount"> & { amount: string };
const receiptFields = ["amount", "balanceBefore", "balanceAfter"] as const;
const pointsFields = [
  "availableDelta",
  "availableBalanceAfter",
  "frozenDelta",
  "frozenBalanceAfter",
] as const;
const reputationFields = ["delta", "balanceAfter"] as const;
export type Receipt = DisplayTotals<Schema["AdjustmentReceipt"], (typeof receiptFields)[number]>;
export type PointsRow = DisplayTotals<Schema["PointsLedgerEntry"], (typeof pointsFields)[number]>;
export type ReputationRow = DisplayTotals<
  Schema["ReputationEntry"],
  (typeof reputationFields)[number]
>;

export const accountKey = (userId: string) =>
  ["console", "admin", "incentives", "account", userId] as const;
export function accountOptions(userId: string) {
  return queryOptions({
    queryKey: [...accountKey(userId), "summary"],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/incentives/accounts/{userId}", {
        signal,
        parseAs: "text",
        params: { path: { userId } },
      });
      if (!data) throw new Error("未收到账户快照。");
      return readExactTotals(
        "AdminAccountSnapshot",
        data,
        "availablePoints",
        "frozenPoints",
        "reputationScore",
        "version",
      );
    },
  });
}
export function pointsOptions(userId: string, page: number, size: number) {
  return queryOptions({
    queryKey: [...accountKey(userId), "points", page, size],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET(
        "/api/v1/admin/incentives/accounts/{userId}/points-ledger",
        { signal, parseAs: "text", params: { path: { userId }, query: { page, size } } },
      );
      if (!data) throw new Error("未收到积分流水。");
      return readExactLedgerPage("PageResultPointsLedgerEntry", data, ...pointsFields);
    },
  });
}
export function reputationOptions(userId: string, page: number, size: number) {
  return queryOptions({
    queryKey: [...accountKey(userId), "reputation", page, size],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET(
        "/api/v1/admin/incentives/accounts/{userId}/reputation-events",
        { signal, parseAs: "text", params: { path: { userId }, query: { page, size } } },
      );
      if (!data) throw new Error("未收到信誉流水。");
      return readExactLedgerPage("PageResultReputationEntry", data, ...reputationFields);
    },
  });
}
export async function postAdjustment(userId: string, draft: DraftAdjustment): Promise<Receipt> {
  const amount = adjustmentForm.shape.amount.parse(draft.amount);
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/incentives/accounts/{userId}/adjustments",
    {
      parseAs: "text",
      params: { path: { userId } },
      body: { ...draft, amount: Number(amount) },
      bodySerializer: (body) => {
        // OpenAPI 将 int64 映射到 number，序列化时改用已校验的十进制整数，避免入账金额被舍入。
        const properties = Object.entries(body).map(
          ([key, value]) =>
            `${JSON.stringify(key)}:${key === "amount" ? amount : JSON.stringify(value)}`,
        );
        return `{${properties.join(",")}}`;
      },
    },
  );
  if (!data) throw new Error("未收到调账回执，请使用原幂等键重试。");
  return readExactTotals("AdjustmentReceipt", data, ...receiptFields);
}
