import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { memberQuery } from "../../../lib/member-api";

const summary = ["incentives", "summary"] as const;
const ledger = ["incentives", "points-ledger"] as const;
const tasks = ["incentives", "tasks"] as const;

type Owner = string | undefined;

export function incentiveSummaryKey(owner: Owner): readonly unknown[] {
  return ["me", owner, ...summary];
}

export function pointsLedgerKey(owner: Owner): readonly unknown[] {
  return ["me", owner, ...ledger];
}

export function tasksKey(owner: Owner): readonly unknown[] {
  return ["me", owner, ...tasks];
}

export function summaryOptions(
  owner: Owner,
): UseQueryOptions<components["schemas"]["IncentiveSummary"]> {
  return memberQuery(owner, summary, (client, signal) =>
    client.GET("/api/v1/me/incentives/summary", { signal, cache: "no-store" }),
  );
}

export function badgesOptions(
  owner: Owner,
): UseQueryOptions<components["schemas"]["BadgeProgress"][]> {
  return memberQuery(owner, ["incentives", "badges"], (client, signal) =>
    client.GET("/api/v1/me/incentives/badges", { signal, cache: "no-store" }),
  );
}

export function ledgerOptions(
  owner: Owner,
  page: number,
  size: number,
): UseQueryOptions<components["schemas"]["PageResultPointsLedgerEntry"]> {
  return memberQuery(owner, [...ledger, page, size], (client, signal) =>
    client.GET("/api/v1/me/incentives/points-ledger", {
      params: { query: { page, size } },
      signal,
      cache: "no-store",
    }),
  );
}

export function tasksOptions(owner: Owner): UseQueryOptions<components["schemas"]["TaskView"][]> {
  return memberQuery(owner, tasks, (client, signal) =>
    client.GET("/api/v1/me/incentives/tasks", { signal, cache: "no-store" }),
  );
}
