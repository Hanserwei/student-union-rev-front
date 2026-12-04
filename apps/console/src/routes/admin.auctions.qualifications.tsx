import { createFileRoute } from "@tanstack/react-router";
import { QualificationsPage, qualificationSearch } from "../features/auctions";
export const Route = createFileRoute("/admin/auctions/qualifications")({
  validateSearch: qualificationSearch,
  component: QualificationsPage,
});
