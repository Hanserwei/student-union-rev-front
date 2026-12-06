import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { expect } from "vitest";

export const auditRecord = {
  id: "51de03cb-f7b1-4365-96a2-0041b5082285",
  actorUserId: "40863676-7c06-4b59-973b-2a8ace662e37",
  actorRoles: ["ADMIN", "MEMBER"],
  module: "identity",
  action: "USER_SESSIONS_REVOKED",
  targetType: "USER_ACCOUNT",
  targetId: "bc70c82c-332f-47a6-8030-e3840da5f3f6",
  cityCode: "cd",
  occurredAt: "2026-06-12T03:15:00Z",
  reason: "设备遗失",
  traceId: "trace-session-revoked",
  detailJson: { revokedSessionCount: 3 },
} satisfies components["schemas"]["AdminAuditRecord"];

export const auditFacets = {
  modules: ["identity", "catalog", "content"],
  actions: ["USER_SESSIONS_REVOKED", "LISTING_DELETED"],
  targetTypes: ["USER_ACCOUNT", "LISTING"],
} satisfies components["schemas"]["AdminAuditFacets"];

export function auditHandlers(
  observe?: (url: URL) => void,
  detailJson: unknown = auditRecord.detailJson,
) {
  return [
    http.get("*/api/v1/admin/audit-logs/facets", ({ request }) => {
      expect(request.headers.has("X-City-Code")).toBe(false);
      return HttpResponse.json(auditFacets);
    }),
    http.get("*/api/v1/admin/audit-logs", ({ request }) => {
      expect(request.headers.has("X-City-Code")).toBe(false);
      observe?.(new URL(request.url));
      return HttpResponse.json({
        items: [{ ...auditRecord, detailJson }],
        totalElements: 45,
      } satisfies components["schemas"]["PageResultAdminAuditRecord"]);
    }),
    http.get("*/api/v1/admin/regions/cities", ({ request }) => {
      expect(request.headers.has("X-City-Code")).toBe(false);
      return HttpResponse.json([
        {
          code: "cd",
          name: "成都",
          enabled: true,
          districtCount: 1,
          sortOrder: 0,
          version: 1,
        } satisfies components["schemas"]["AdminCity"],
      ]);
    }),
  ];
}
