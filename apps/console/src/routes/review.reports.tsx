import { createFileRoute } from "@tanstack/react-router";
import { ReportQueuePage, reportQueueSearch } from "../features/review";
export const Route = createFileRoute("/review/reports")({
  validateSearch: reportQueueSearch,
  component: ReportQueuePage,
});
