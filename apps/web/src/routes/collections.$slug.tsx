import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "../features/collections";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/collections/$slug")({
  validateSearch: pagingSchema,
  component: CollectionPage,
});
