import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { activity } from "./incentive-activity-fixture";
import { operationsServer } from "./operations-server";

export { activity };

type Schema = components["schemas"];
export const id = "f45bb2e9-b495-4309-96a3-221830b4cf7f";
export const memberId = "e1630fd2-1609-4bfc-9393-b24f6716d13b";
export const day = "2026-06-02";
export const task = {
  id,
  title: "观测任务",
  code: "SPEECH",
  description: "累计有效发言",
  targetValue: 6,
  rewardPoints: 15,
  rewardReputation: 2,
  sortOrder: 0,
  enabled: true,
  claimedCount: 3,
  version: 5,
} satisfies Schema["AdminTask"];
export const ladder = [0, 20, 40, 80].map((value, i) => ({
  tierLevel: i + 1,
  code: `T${i + 1}`,
  name: `信誉徽章 ${i + 1}`,
  description: "贡献等级",
  iconKey: "star",
  requiredReputation: value,
  enabled: true,
  version: 6,
})) satisfies Schema["AdminBadge"][];
export function conflict(detail: string): Response {
  return HttpResponse.json(
    { code: "CONFLICT", detail },
    { status: 409, headers: { "Content-Type": "application/problem+json" } },
  );
}
export function incentiveServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() =>
    server.use(
      http.get("*/api/v1/admin/incentives/activities", () =>
        HttpResponse.json({ items: [activity], totalElements: 1 }),
      ),
      http.get("*/api/v1/admin/incentives/activities/:id", () => HttpResponse.json(activity)),
      http.get("*/api/v1/admin/incentives/tasks", () => HttpResponse.json([task])),
      http.get("*/api/v1/admin/incentives/tasks/:id", () => HttpResponse.json(task)),
      http.get("*/api/v1/admin/incentives/badges", () => HttpResponse.json([...ladder].reverse())),
      http.get("*/api/v1/admin/incentives/rankings/:statDate", ({ params }) =>
        HttpResponse.json({
          statDate: params.statDate,
          participantCount: 1,
          settled: false,
          rankings: {
            items: [
              {
                userId: memberId,
                username: "alice_tg",
                statDate: String(params.statDate),
                rankPosition: 1,
                messageCount: 8,
                rewardPoints: 0,
              } satisfies Schema["AdminRankingEntry"],
            ],
            totalElements: 1,
          },
        }),
      ),
    ),
  );
  return server;
}
