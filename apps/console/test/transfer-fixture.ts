import type { TransferJob } from "../src/features/transfer";

export const EXPORT_JOB_ID = "11111111-2222-4333-8444-555555555555";

export function makeExportJob(overrides: Partial<TransferJob> = {}): TransferJob {
  return {
    id: EXPORT_JOB_ID,
    direction: "EXPORT",
    dataset: "audit-logs",
    format: "XLSX",
    status: "RUNNING",
    processedRows: 40_000,
    totalRows: 100_000,
    failedRows: 0,
    fileSizeBytes: 0,
    durationMs: null,
    resultAvailable: false,
    errorsAvailable: false,
    version: 2,
    createdAt: "2026-12-10T08:00:00Z",
    ...overrides,
  };
}

export const BUNDLE_JOB_ID = "74b369de-74b4-45a9-8b8d-dc30b338e71b";
export const bundleUploadPath = "*/api/v1/admin/data-transfer/jobs/imports/catalog-bundle";

export function makeBundleJob(overrides: Partial<TransferJob> = {}): TransferJob {
  return {
    id: BUNDLE_JOB_ID,
    direction: "IMPORT",
    dataset: "catalog-bundle",
    status: "SUCCEEDED",
    format: "ZIP",
    processedRows: 5,
    failedRows: 0,
    version: 2,
    fileSizeBytes: 10,
    resultAvailable: false,
    errorsAvailable: false,
    params: { options: { dryRun: "false" } },
    ...overrides,
  };
}
