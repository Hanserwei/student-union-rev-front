import { type BrowserContext, expect } from "@playwright/test";
import type { components } from "../../packages/api-client/src/generated/schema";

export const announcementId = "c92d9713-f640-4120-ad14-a1c4cd7904ee";
export const memberId = "b112445a-7f81-4ab4-920d-3213e43baaf2";

const announcement = {
  id: announcementId,
  title: "夏季服务时间",
  summary: "夏季工作时间安排",
  sourceName: "服务中心",
  cityCode: null,
  category: "OFFICIAL",
  pinned: false,
  pinOrder: 0,
  version: 1,
  publishStatus: "DRAFT",
} satisfies components["schemas"]["AdminAnnouncementCard"];

const member = {
  userId: memberId,
  username: "liuyun",
  displayName: "刘云",
  status: "ACTIVE",
  roles: ["MEMBER"],
  version: 2,
  telegramBound: false,
  createdAt: "2026-06-11T06:30:00Z",
} satisfies components["schemas"]["AdminUserSummary"];

const entry = {
  id: "99b837da-161c-4506-b257-a15070629355",
  actorUserId: "be3e5314-c704-4321-859a-bce9978d2704",
  actorRoles: ["ADMIN"],
  module: "identity",
  action: "USER_ACTIVATED",
  targetType: "USER_ACCOUNT",
  targetId: memberId,
  occurredAt: "2026-06-12T06:30:00Z",
  reason: "按会员申请恢复账号",
  detailJson: { accountStatus: "ACTIVE" },
  traceId: "trace-activation",
} satisfies components["schemas"]["AdminAuditRecord"];

export async function consoleContentFixtures(context: BrowserContext): Promise<void> {
  let body = "原始安排";
  let version = announcement.version;
  await context.route("**/api/v1/admin/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice("/api/v1/admin".length);
    expect(request.headers()["x-city-code"]).toBeUndefined();
    if (path === "/content/stats") {
      return route.fulfill({
        json: {
          activeNotices: 0,
          draftAnnouncements: 1,
          publishedAnnouncements: 0,
          publishedEntertainments: 0,
          publishedFaqs: 0,
        } satisfies components["schemas"]["AdminContentStats"],
      });
    }
    if (path === "/content/announcements") {
      return route.fulfill({ json: { items: [{ ...announcement, version }], totalElements: 1 } });
    }
    if (path === `/content/announcements/${announcementId}`) {
      if (request.method() === "PUT") {
        expect(request.headers()["x-xsrf-token"]).toBe("console-session");
        expect(request.postDataJSON()).toMatchObject({
          expectedVersion: version,
          body: "## 暑期开放安排",
        });
        version += 1;
        body = request.postDataJSON().body;
        return route.fulfill({
          json: { id: announcementId, version } satisfies components["schemas"]["ContentRevision"],
        });
      }
      return route.fulfill({
        json: {
          ...announcement,
          body,
          version,
        } satisfies components["schemas"]["AdminAnnouncementDetail"],
      });
    }
    if (path === "/users") {
      return route.fulfill({ json: { items: [member], totalElements: 1 } });
    }
    if (path === "/users/stats") {
      return route.fulfill({
        json: {
          totalUsers: 2,
          activeUsers: 2,
          suspendedUsers: 0,
          adminCount: 1,
          reviewerCount: 0,
          newUsersLast24h: 1,
          pendingReferrals: 0,
          qualifiedReferrals: 0,
          telegramBoundUsers: 0,
        } satisfies components["schemas"]["AdminUserStats"],
      });
    }
    if (path === `/users/${memberId}`) {
      return route.fulfill({
        json: {
          ...member,
          qualifiedReferralCount: 0,
          favoriteCount: 1,
          activeSessionCount: 1,
          grantedReviewCities: [],
          telegram: { bound: false },
        } satisfies components["schemas"]["AdminUserDetail"],
      });
    }
    if (path === "/audit-logs/facets") {
      return route.fulfill({
        json: {
          modules: [entry.module],
          actions: [entry.action],
          targetTypes: [entry.targetType],
        } satisfies components["schemas"]["AdminAuditFacets"],
      });
    }
    if (path === "/audit-logs") {
      const matches =
        url.searchParams.get("targetId") === memberId &&
        url.searchParams.get("action") === entry.action;
      return route.fulfill({
        json: { items: matches ? [entry] : [], totalElements: Number(matches) },
      });
    }
    return route.fallback();
  });
}
