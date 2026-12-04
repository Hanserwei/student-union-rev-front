import { createFileRoute } from "@tanstack/react-router";
import { ReportDetailPage, reportQueueSearch } from "../features/review";
export const Route = createFileRoute("/review/reports_/$reportId")({
  validateSearch: reportQueueSearch,
  component: ReportDetailPage,
});
