import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { AuditSearch } from "../schemas/search";

export type AuditRecord = components["schemas"]["AdminAuditRecord"];
export type AuditFacets = components["schemas"]["AdminAuditFacets"];

type AuditResult = components["schemas"]["PageResultAdminAuditRecord"];

export const auditFacetsOptions = queryOptions<AuditFacets>({
  queryKey: ["console", "admin", "audit-logs", "facets"],
  staleTime: 60_000,
  queryFn: async ({ signal }): Promise<AuditFacets> => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/audit-logs/facets", { signal });
    if (!data) throw new Error("未收到审计筛选选项，请重试。");
    return data;
  },
});

export function auditLogOptions(search: AuditSearch): ReturnType<typeof queryOptions<AuditResult>> {
  const query = {
    page: search.page ?? 0,
    size: search.size ?? 20,
    actorUserId: search.actorUserId ?? null,
    module: search.module ?? null,
    action: search.action ?? null,
    targetType: search.targetType ?? null,
    targetId: search.targetId ?? null,
    cityCode: search.cityCode ?? null,
    from: search.from ?? null,
    to: search.to ?? null,
  };
  return queryOptions<AuditResult>({
    queryKey: ["console", "admin", "audit-logs", query],
    queryFn: async ({ signal }): Promise<AuditResult> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/audit-logs", {
        signal,
        params: { query },
        cache: "no-store",
      });
      if (!data) throw new Error("未收到审计日志。");
      return data;
    },
  });
}
