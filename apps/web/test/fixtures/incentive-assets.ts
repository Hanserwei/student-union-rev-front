import type { components } from "@student-union/api-client";

export const starterBadge = {
  name: "初识",
  code: "MEMBER",
  iconKey: "member",
  unlocked: true,
  requiredReputation: 0,
  remainingReputation: 0,
  tierLevel: 1,
} satisfies components["schemas"]["BadgeProgress"];

export const nextBadge = {
  name: "贡献者",
  code: "CONTRIBUTOR",
  iconKey: "contributor",
  unlocked: false,
  requiredReputation: 23,
  remainingReputation: 11,
  tierLevel: 2,
} satisfies components["schemas"]["BadgeProgress"];

export const memberAssets = {
  availablePoints: 120,
  frozenPoints: 30,
  totalPoints: 150,
  reputationScore: 12,
  currentBadge: starterBadge,
  nextBadge,
  unlockedBadgeCount: 1,
  totalBadgeCount: 2,
} satisfies components["schemas"]["IncentiveSummary"];

export const claimableTask = {
  id: "e216f983-36f1-49f1-9a0e-1d42e9586dd8",
  title: "完成首次发言",
  description: "在会员社区留下第一条发言。",
  currentValue: 1,
  targetValue: 1,
  rewardPoints: 8,
  rewardReputation: 2,
  status: "CLAIMABLE",
} satisfies components["schemas"]["TaskView"];

export const pointEntry = {
  id: "d987e5e0-0cc0-4dc8-adfe-9f4558355fde",
  occurredAt: "2026-08-12T08:00:00Z",
  description: "参拍冻结",
  availableDelta: -5,
  frozenDelta: 5,
  availableBalanceAfter: 120,
  frozenBalanceAfter: 30,
} satisfies components["schemas"]["PointsLedgerEntry"];
