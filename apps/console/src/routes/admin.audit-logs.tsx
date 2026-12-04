import { createFileRoute } from "@tanstack/react-router";
import { AuditPage, auditSearch } from "../features/audit";

export const Route = createFileRoute("/admin/audit-logs")({
  validateSearch: auditSearch,
  component: AuditPage,
});
