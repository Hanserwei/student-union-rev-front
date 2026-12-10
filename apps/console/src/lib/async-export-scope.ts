import type { TransferExportDataset } from "../features/transfer";
import type { AdminCsvExportRequest } from "./export-csv";

interface AsyncExportScope {
  dataset: TransferExportDataset;
  from: string | null;
  to: string | null;
  matchesFilters: boolean;
}

/** 异步契约只接受时间范围。有其他有效筛选时，快捷入口不能提交范围更大的台账。 */
export function asyncExportScope(request: AdminCsvExportRequest): AsyncExportScope | undefined {
  if (
    request.path !== "/api/v1/admin/audit-logs/export" &&
    request.path !== "/api/v1/admin/users/export"
  )
    return undefined;
  const matchesFilters = Object.entries(request.query ?? {}).every(
    ([field, value]) => ["format", "from", "to"].includes(field) || value == null || value === "",
  );
  if (request.path === "/api/v1/admin/audit-logs/export") {
    return {
      dataset: "audit-logs",
      from: request.query?.from ?? null,
      to: request.query?.to ?? null,
      matchesFilters,
    };
  }
  return { dataset: "users", from: null, to: null, matchesFilters };
}
