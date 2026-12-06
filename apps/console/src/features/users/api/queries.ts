import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { ReferralSearch, UserSearch } from "../schemas/search";

export type UserDetail = components["schemas"]["AdminUserDetail"];
export const usersKey = ["console", "admin", "users"] as const;
export const referralsKey = ["console", "admin", "referrals"] as const;

export const userStatsOptions = queryOptions({
  queryKey: [...usersKey, "stats"],
  queryFn: async ({ signal }): Promise<components["schemas"]["AdminUserStats"]> => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/users/stats", { signal });
    if (!data) throw new Error("未收到会员统计。");
    return data;
  },
});
export function userListOptions(search: UserSearch) {
  return queryOptions({
    queryKey: [...usersKey, "list", search],
    queryFn: async ({ signal }): Promise<components["schemas"]["PageResultAdminUserSummary"]> => {
      const { q, status, role, telegramBound, reviewCityCode, page, size } = search;
      const { data } = await adminClient.fetch.GET("/api/v1/admin/users", {
        signal,
        params: {
          query: {
            page,
            size,
            q: q ?? null,
            status: status ?? null,
            role: role ?? null,
            telegramBound: telegramBound ?? null,
            reviewCityCode: reviewCityCode ?? null,
          },
        },
      });
      if (!data) throw new Error("未收到会员列表。");
      return data;
    },
  });
}

export function userDetailOptions(userId: string) {
  return queryOptions({
    queryKey: [...usersKey, "detail", userId],
    queryFn: async ({ signal }): Promise<UserDetail> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/users/{userId}", {
        signal,
        params: { path: { userId } },
      });
      if (!data) throw new Error("未收到会员详情。");
      return data;
    },
  });
}

export function referralListOptions(search: ReferralSearch) {
  return queryOptions({
    queryKey: [...referralsKey, search],
    queryFn: async ({ signal }): Promise<components["schemas"]["PageResultAdminReferralEntry"]> => {
      const { q, inviterUserId, inviteeUserId, status, page, size } = search;
      const { data } = await adminClient.fetch.GET("/api/v1/admin/referrals", {
        signal,
        params: {
          query: {
            q: q ?? null,
            inviterUserId: inviterUserId ?? null,
            inviteeUserId: inviteeUserId ?? null,
            status: status ?? null,
            page,
            size,
          },
        },
      });
      if (!data) throw new Error("未收到邀请关系。");
      return data;
    },
  });
}
