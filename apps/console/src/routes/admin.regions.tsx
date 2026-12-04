import { createFileRoute } from "@tanstack/react-router";
import { RegionsPage, regionsSearch } from "../features/regions";
export const Route = createFileRoute("/admin/regions")({
  validateSearch: regionsSearch,
  component: RegionsPage,
});
