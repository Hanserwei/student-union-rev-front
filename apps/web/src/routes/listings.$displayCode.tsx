import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { ListingDetailPage } from "../features/listings";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/listings/$displayCode")({
  validateSearch: pagingSchema,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20 })] },
  component: ListingDetailPage,
});
