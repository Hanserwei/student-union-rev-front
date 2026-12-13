import { type BrowserContext, expect } from "@playwright/test";
import type { components } from "../../packages/api-client/src/generated/schema";
import { dashboardStats } from "./console-statistics";

type Schema = components["schemas"];

export const listingId = "b70f9bf2-8190-4ae2-848e-6a9d26fd9d50";
export const reportId = "a45fce44-6ef4-4bd9-9658-f70d3a5be9c6";
const cities = [
  { cityCode: "cd", name: "成都" },
  { cityCode: "cq", name: "重庆" },
] satisfies Schema["CitySummary"][];

export interface ConsoleSessionOptions {
  /** 覆盖默认测试账号（默认管理员 operator），便于按角色验证权限与引导差异。 */
  account?: Required<Pick<Schema["MyAccount"], "username" | "displayName" | "roles">> &
    Pick<Schema["MyAccount"], "userId">;
  /**
   * 控制台新手引导初始态：
   * - `"completed"`（默认）：预置当前版本入门引导已读态，避免遮罩阻塞既有业务回归测试；
   * - `"fresh"`：保持干净的 `localStorage`，用于真实端到端验证首次进入自动弹出。
   */
  onboarding?: "completed" | "fresh";
}

export async function consoleSession(
  context: BrowserContext,
  options: ConsoleSessionOptions = {},
): Promise<string[]> {
  let loggedIn = false,
    verified = false,
    approved = false;
  const requests: string[] = [];
  const account = {
    username: options.account?.username ?? "operator",
    displayName: options.account?.displayName ?? "审核管理员",
    roles: options.account?.roles ?? ["ADMIN"],
    favoriteCount: 0,
    ...(options.account?.userId ? { userId: options.account.userId } : {}),
  } satisfies Schema["MyAccount"];
  if ((options.onboarding ?? "completed") === "completed") {
    const accountKey = account.userId ?? account.username;
    await context.addInitScript(
      ({ key, payload }) => {
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(key, payload);
        }
      },
      {
        key: "su.console.onboarding",
        payload: JSON.stringify({
          state: {
            version: 1,
            completed: {
              [accountKey]: { "admin-intro": 1, "reviewer-intro": 1 },
            },
          },
          version: 1,
        }),
      },
    );
  }
  await context.route("**/api/v1/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.slice(7),
      headers = req.headers();
    const csrf = loggedIn ? "console-session" : "console-guest";
    requests.push(`${req.method()} ${path}${url.search}`);
    if (req.method() !== "GET") expect(headers["x-xsrf-token"]).toBe(csrf);
    if (path === "/public/ping")
      return route.fulfill({
        json: { service: "Student Union" },
        headers: { "Set-Cookie": `XSRF-TOKEN=${csrf}; Path=/; SameSite=Lax` },
      });
    if (path === "/public/auth/login") {
      expect(req.postDataJSON()).toEqual({ username: account.username, password: "test-password" });
      loggedIn = true;
      return route.fulfill({
        json: account,
        headers: { "Set-Cookie": "XSRF-TOKEN=; Path=/; Max-Age=0" },
      });
    }
    if (!loggedIn) return route.fulfill({ status: 401 });
    if (path === "/auth/logout") {
      loggedIn = false;
      return route.fulfill({
        status: 204,
        headers: { "Set-Cookie": "XSRF-TOKEN=; Path=/; Max-Age=0" },
      });
    }
    if (path === "/me") return route.fulfill({ json: account });
    if (path === "/review/cities") {
      expect(headers["x-city-code"]).toBeUndefined();
      return route.fulfill({ json: cities });
    }
    const city = headers["x-city-code"];
    if (path.startsWith("/review/")) expect(["cd", "cq"]).toContain(city);
    if (path.startsWith("/admin/")) expect(city).toBeUndefined();
    const listing = {
      id: listingId,
      displayCode: "CQ-201",
      stageName: "档案样例",
      cityCode: "cq",
      complianceStatus: verified ? "VERIFIED" : "PENDING",
      publishStatus: "DRAFT",
      version: verified ? 3 : 2,
    } as const satisfies Schema["AdminListingRow"];
    const report = {
      listingId,
      reportId,
      displayCode: "CQ-201",
      stageName: "档案样例",
      version: approved ? 5 : 4,
      reviewStatus: approved ? "APPROVED" : "PENDING_REVIEW",
      complianceStatus: approved ? "VERIFIED" : "PENDING",
      anonymous: false,
      guestSubmission: true,
      pinned: false,
      evidenceCount: 0,
    } satisfies Schema["ReviewQueueItem"];
    const confirm = { contentLawful: true, publicationAuthorized: true };
    if (path === "/review/listings/stats")
      return route.fulfill({
        json: { pendingCount: 1, verifiedUnpublishedCount: 0, revokedCount: 0 },
      });
    if (path === "/review/reports/stats")
      return route.fulfill({
        json: {
          pendingCount: 1,
          pendingWithEvidenceCount: 0,
          approvedTodayCount: 0,
          revokedCount: 0,
        },
      });
    if (path === "/review/listings")
      return route.fulfill({
        json: {
          items: city === "cq" && !verified ? [listing] : [],
          totalElements: city === "cq" && !verified ? 1 : 0,
        },
      });
    if (path === `/review/listings/${listingId}`)
      return route.fulfill({ json: { ...listing, verifiedBadge: false } });
    if (path === `/review/listings/${listingId}/verify`) {
      expect(city).toBe("cq");
      expect(req.postDataJSON()).toEqual({ ...confirm, expectedVersion: 2, note: null });
      verified = true;
      return route.fulfill({ json: { ...listing, complianceStatus: "VERIFIED", version: 3 } });
    }
    if (path === "/review/reports")
      return route.fulfill({
        json: { items: approved ? [] : [report], totalElements: approved ? 0 : 1 },
      });
    if (path === `/review/reports/${reportId}`)
      return route.fulfill({
        json: {
          ...report,
          status: report.reviewStatus,
          hasVerifiedEvidence: false,
          authorizedMediaBonus: false,
          content: { recommendationRating: 4, valueRating: 3, experienceText: "桌面审核样例。" },
        },
      });
    if (path === `/review/reports/${reportId}/events`) return route.fulfill({ json: [] });
    if (path === `/review/reports/${reportId}/approve`) {
      expect(city).toBe("cq");
      expect(req.postDataJSON()).toEqual({
        ...confirm,
        expectedVersion: 4,
        evidenceVerified: false,
        authorizedMediaBonus: false,
        publicSignatureAuthorized: false,
        publicVerifierLabel: null,
        verifiedAt: null,
      });
      approved = true;
      return route.fulfill({ status: 204 });
    }
    if (path === "/admin/listings")
      return route.fulfill({ json: { items: [listing], totalElements: 1 } });
    if (path === `/admin/listings/${listingId}` && req.method() === "GET")
      return route.fulfill({
        json: { ...listing, verifiedBadge: false } satisfies Schema["AdminListingDetail"],
      });
    for (const [scope, stats] of Object.entries(dashboardStats)) {
      if (path === `/admin/${scope}/stats`) return route.fulfill({ json: stats });
    }
    if (path === "/admin/regions/cities")
      return route.fulfill({
        json: cities
          .filter(
            (c) =>
              !url.searchParams.get("cityCode") || c.cityCode === url.searchParams.get("cityCode"),
          )
          .map(
            (c, i) =>
              ({
                name: c.name,
                code: c.cityCode,
                districtCount: 0,
                enabled: true,
                sortOrder: i,
                version: 0,
              }) satisfies Schema["AdminCity"],
          ),
      });
    if (path.endsWith("/districts")) return route.fulfill({ json: [] });
    return route.fulfill({ status: 404 });
  });
  return requests;
}
