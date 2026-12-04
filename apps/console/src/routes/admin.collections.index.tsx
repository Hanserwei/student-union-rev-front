import { createFileRoute } from "@tanstack/react-router";
import { CollectionListPage, collectionSearch } from "../features/collections";

export const Route = createFileRoute("/admin/collections/")({
  validateSearch: collectionSearch,
  component: CollectionListPage,
});
