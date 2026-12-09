import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { ReportSearch } from "../schemas/reports-search";

export type ReportRow = components["schemas"]["AdminReportRow"];
export const reportAdminKey = ["console", "admin", "reports"] as const;
export function adminReportsOptions(search: ReportSearch) {
  const { cityCode, complianceStatus, reviewStatus, page = 0, size = 20 } = search;
  const query = {
    page,
    size,
    ...(cityCode && { cityCode }),
    ...(reviewStatus && { reviewStatus }),
    ...(complianceStatus && { complianceStatus }),
  };
  return queryOptions({
    queryKey: [...reportAdminKey, "list", query],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/reports", {
        signal,
        params: { query },
      });
      if (!data) throw new Error("未收到报告列表。");
      return data;
    },
  });
}
export function reportStatsOptions(cityCode?: string) {
  return queryOptions({
    queryKey: [...reportAdminKey, "stats", cityCode ?? null],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/reports/stats", {
        signal,
        params: { query: cityCode ? { cityCode } : {} },
      });
      if (!data) throw new Error("未收到报告统计。");
      return data;
    },
  });
}
export function canPin(report: ReportRow): boolean {
  return Boolean(
    report.reportId &&
      report.cityCode &&
      report.reviewStatus === "APPROVED" &&
      report.complianceStatus === "VERIFIED",
  );
}
export async function togglePin(report: ReportRow): Promise<void> {
  if (!report.reportId || !report.cityCode || !canPin(report))
    throw new Error("仅可调整已通过且合规有效的报告。");
  await adminClient.fetch.PATCH("/api/v1/admin/reports/{id}/pin", {
    params: { path: { id: report.reportId } },
    body: { cityCode: report.cityCode, expectedVersion: report.version, pinned: !report.pinned },
  });
}

/** 批量置顶或取消置顶已通过且合规有效的报告。 */
export async function batchPinReports(
  rows: readonly ReportRow[],
  pinned: boolean,
  cityCode?: string,
): Promise<components["schemas"]["BatchOperationResult"]> {
  const items: components["schemas"]["VersionedTargetUUID"][] = [];
  for (const row of rows) {
    if (row.reportId) items.push({ id: row.reportId, expectedVersion: row.version });
  }
  if (items.length === 0) throw new Error("未找到可操作的报告编号，请刷新列表。");
  const { data } = await adminClient.fetch.POST("/api/v1/admin/reports/batch-pin", {
    body: {
      cityCode: cityCode || null,
      pinned,
      items,
    },
  });
  if (!data) throw new Error("未收到批量置顶结果，请刷新列表。");
  return data;
}
