import { createFileRoute } from "@tanstack/react-router";
import { catalogCitySearch, ListingNewPage } from "../features/listings";

export const Route = createFileRoute("/admin/listings/new")({
  validateSearch: catalogCitySearch,
  component: ListingNewPage,
});
