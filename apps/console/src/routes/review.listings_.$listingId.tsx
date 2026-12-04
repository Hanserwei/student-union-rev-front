import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailPage, listingQueueSearch } from "../features/review";
export const Route = createFileRoute("/review/listings_/$listingId")({
  validateSearch: listingQueueSearch,
  component: ListingDetailPage,
});
