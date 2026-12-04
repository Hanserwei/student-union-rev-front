import { createFileRoute } from "@tanstack/react-router";
import { CollectionDetailPage, catalogCitySearch } from "../features/collections";

export const Route = createFileRoute("/admin/collections/$collectionId")({
  validateSearch: catalogCitySearch,
  component: CollectionDetailPage,
});
