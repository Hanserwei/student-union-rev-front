import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { cityFixture } from "./operations-server";

type S = components["schemas"];
export const job = {
  jobId: "7a5ed721-dbe4-44d7-a6a1-121298918ffc",
  assetId: "391eb73f-f8ef-474a-a7cd-69bebcbf5419",
  cityCode: "cd",
  jobType: "TRANSCODE",
  status: "FAILED",
  attempts: 3,
  maxAttempts: 3,
  lastError: "DECODE_FAILURE",
  retentionExpiresAt: "2099-01-01T00:00:00Z",
  purgedAt: null,
} satisfies S["MediaJobSummary"];
export const publication = {
  id: "26742ca5-79c2-4d53-82a3-d4c819dc3430",
  eventType: "ReportApproved",
  listenerId: "incentives.reports",
  publicationDate: "2026-07-01T00:00:00Z",
  status: "FAILED",
  completionAttempts: 2,
} satisfies S["PublicationMetadata"];
export function mediaHandlers(rows: S["MediaJobSummary"][] = []) {
  return [
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
    http.get("*/api/v1/admin/media/stats", () =>
      HttpResponse.json({
        failedJobCount: 2,
        processingJobCount: 0,
        pendingJobCount: 0,
        expiredPendingPurgeCount: 1,
        orphanPendingPurgeCount: 2,
        deniedAccessLast24hCount: 1,
      } satisfies S["MediaOpsStats"]),
    ),
    http.get("*/api/v1/admin/media/jobs", () =>
      HttpResponse.json({
        items: rows,
        totalElements: rows.length,
      } satisfies S["PageResultMediaJobSummary"]),
    ),
  ];
}
export function eventHandlers(rows: S["PublicationMetadata"][] = []) {
  return [
    http.get("*/api/v1/admin/system/events/stats", () =>
      HttpResponse.json({
        incompleteCount: 120,
        failedCount: 115,
        processingCount: 3,
        stalePublishedCount: 2,
        completedLast24hCount: 401,
      } satisfies S["PublicationStats"]),
    ),
    http.get("*/api/v1/admin/system/events/incomplete", () =>
      HttpResponse.json({
        items: rows,
        totalElements: rows.length,
      } satisfies S["PageResultPublicationMetadata"]),
    ),
  ];
}
