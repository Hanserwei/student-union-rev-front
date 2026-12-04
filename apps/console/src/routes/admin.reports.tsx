import { createFileRoute } from "@tanstack/react-router";
import { ReportsAdminPage, reportAdminSearch } from "../features/reports-admin";
export const Route = createFileRoute("/admin/reports")({
  validateSearch: reportAdminSearch,
  component: ReportsAdminPage,
});
