import { createFileRoute } from "@tanstack/react-router";
import { CollectionNewPage, catalogCitySearch } from "../features/collections";

export const Route = createFileRoute("/admin/collections/new")({
  validateSearch: catalogCitySearch,
  component: CollectionNewPage,
});
