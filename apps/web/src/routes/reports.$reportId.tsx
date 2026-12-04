import { createFileRoute } from "@tanstack/react-router";
import { ReportDetailPage } from "../features/reports";

export const Route = createFileRoute("/reports/$reportId")({
  component: ReportDetailPage,
});
