import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "../features/dashboard";
import { catalogCitySearch } from "../lib/catalog-search";
export const Route = createFileRoute("/admin/dashboard")({
  validateSearch: catalogCitySearch,
  component: DashboardPage,
});
