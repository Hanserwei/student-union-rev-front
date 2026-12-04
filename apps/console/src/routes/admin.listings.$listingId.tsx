import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailPage, listingDetailSearch } from "../features/listings";

export const Route = createFileRoute("/admin/listings/$listingId")({
  validateSearch: listingDetailSearch,
  component: ListingDetailPage,
});
