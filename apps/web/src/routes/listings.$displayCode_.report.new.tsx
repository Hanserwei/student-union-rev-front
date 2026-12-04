import { createFileRoute } from "@tanstack/react-router";
import { NewReportPage } from "../features/reports";

export const Route = createFileRoute("/listings/$displayCode_/report/new")({
  component: NewReportPage,
});
