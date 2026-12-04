import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { cityFixture, operationsServer } from "./operations-server";

export const targetId = "96fefa12-bbec-4267-8995-d54987388b79";
export const actorId = "22b3fb52-23dd-4ef5-bc72-c353e71b1277";
export const targetPath = `/admin/users/${targetId}`;
export const account = {
  userId: targetId,
  username: "reader",
  displayName: "东桥读者",
  status: "ACTIVE",
  roles: ["MEMBER", "REVIEWER"],
  version: 7,
  activeSessionCount: 4,
  favoriteCount: 6,
  qualifiedReferralCount: 2,
  grantedReviewCities: ["cd"],
  telegram: { bound: true, username: "reader_t", externalUserId: "456" },
} satisfies components["schemas"]["AdminUserDetail"];
export const stats = {
  activeUsers: 10,
  suspendedUsers: 2,
  totalUsers: 12,
  adminCount: 1,
  reviewerCount: 2,
  telegramBoundUsers: 3,
  newUsersLast24h: 1,
  pendingReferrals: 1,
  qualifiedReferrals: 3,
} satisfies components["schemas"]["AdminUserStats"];
export function usersServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() => {
    server.use(
      http.get("*/api/v1/me", () =>
        HttpResponse.json({
          userId: actorId,
          roles: ["ADMIN"],
          favoriteCount: 0,
        } satisfies components["schemas"]["MyAccount"]),
      ),
      http.get("*/api/v1/admin/users/stats", () => HttpResponse.json(stats)),
      http.get(`*/api/v1/admin/users/${targetId}`, () => HttpResponse.json(account)),
      http.get("*/api/v1/admin/regions/cities", () =>
        HttpResponse.json([
          cityFixture,
          { ...cityFixture, code: "hz", name: "杭州", enabled: false },
        ]),
      ),
    );
  });
  return server;
}
export function enter(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
export async function openAction(title: string): Promise<void> {
  fireEvent.click(await screen.findByRole("button", { name: title }));
}
export function submitReason(title: string, reason: string): void {
  enter("操作理由", reason);
  fireEvent.click(screen.getByRole("button", { name: `确认${title}` }));
}
