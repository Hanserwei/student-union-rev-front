import { type BrowserContext, expect } from "@playwright/test";

import { browseResponses, listing } from "./member-browse";

import { memberEconomy } from "./member-economy";

const { id: listingId, displayCode } = listing;
const user = {
  userId: "30000000-0000-4000-8000-000000000001",
  username: "member01",
  displayName: "林同学",
  telegram: { bound: true },
};
const evidence = { assetId: "40000000-0000-4000-8000-000000000001", claimToken: "fixture-claim" };

export async function mockMemberSession(context: BrowserContext): Promise<string[]> {
  const economy = memberEconomy();
  let loggedIn = false;
  let saved = false;
  const events: string[] = [];
  await context.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.slice("/api/v1".length);
    const write = request.method() !== "GET";
    const token = loggedIn ? "member-csrf" : "guest-csrf";
    if (write) {
      expect(request.headers()["x-xsrf-token"]).toBe(token);
      events.push(path);
    }
    if (path === "/public/ping") {
      events.push(path);
      return route.fulfill({
        json: { service: "web" },
        headers: { "set-cookie": `XSRF-TOKEN=${token}; Path=/; SameSite=Lax` },
      });
    }
    if (path === "/public/auth/login" && write) {
      expect(request.postDataJSON()).toMatchObject({
        username: user.username,
        password: "TestMember2026",
      });
      loggedIn = true;
      return route.fulfill({
        json: user,
        headers: { "set-cookie": "XSRF-TOKEN=; Path=/; Max-Age=0" },
      });
    }
    if (!write && browseResponses.has(path))
      return route.fulfill({ json: browseResponses.get(path) });
    if (!loggedIn) return route.fulfill({ status: 401 });
    if (path === "/auth/logout" && write) {
      loggedIn = false;
      return route.fulfill({
        status: 204,
        headers: { "set-cookie": "XSRF-TOKEN=; Path=/; Max-Age=0" },
      });
    }
    const economyResponse = economy(route, path);
    if (economyResponse) return economyResponse;
    if (path === "/me")
      return route.fulfill({ json: { ...user, roles: ["MEMBER"], favoriteCount: Number(saved) } });
    if (path === "/me/favorites/status") return route.fulfill({ json: saved ? [listingId] : [] });
    if (path === `/me/favorites/${displayCode}` && request.method() === "PUT") {
      saved = true;
      return route.fulfill({ status: 204 });
    }
    if (path === "/me/favorites")
      return route.fulfill({
        json: {
          totalElements: Number(saved),
          items: saved
            ? [
                {
                  listingId,
                  displayCode,
                  cityCode: "cd",
                  stageName: "青禾",
                  verifiedBadge: false,
                  tags: [{ name: "已核验" }],
                },
              ]
            : [],
        },
      });
    if (path === "/me/invites")
      return route.fulfill({
        json: {
          inviteCode: "JOINME",
          qualifiedCount: 2,
          pendingCount: 1,
          records: {
            totalElements: 1,
            items: [{ maskedDisplayName: "苏**", telegramBound: true }],
          },
        },
      });
    if (path === "/me/incentives/referral-rewards")
      return route.fulfill({ json: { earnedPoints: 37 } });
    if (path === `/listings/${displayCode}/real-shots`) return route.fulfill({ json: [] });
    if (path === "/public/media/review-evidences" && write) {
      const headers = request.headers();
      expect(headers["x-city-code"]).toBe("cd");
      expect(headers["content-type"]).toMatch(/^multipart\/form-data; boundary=/);
      const body = request.postDataBuffer();
      const parts = await new Response(body ? Uint8Array.from(body) : undefined, {
        headers: { "Content-Type": headers["content-type"] ?? "" },
      }).formData();
      expect(parts.get("file")).toMatchObject({ name: "凭证.png", type: "image/png" });
      return route.fulfill({
        status: 201,
        json: { ...evidence, contentType: "image/png", processingStatus: "READY", sizeBytes: 68 },
      });
    }
    if (path === `/public/listings/${displayCode}/reports` && write) {
      expect(request.headers()["x-city-code"]).toBe("cd");
      expect(request.postDataJSON()).not.toHaveProperty("ageBracket");
      expect(request.postDataJSON()).toMatchObject({
        evidences: [evidence],
        valueRating: 4,
        recommendationRating: 5,
      });
      return route.fulfill({
        status: 201,
        json: {
          displayCode,
          reviewStatus: "PENDING_REVIEW",
          evidenceCount: 1,
          rewardEligible: true,
        },
      });
    }
    throw new Error(`会员验收中出现未预期的请求 ${request.method()} ${path}`);
  });
  return events;
}
