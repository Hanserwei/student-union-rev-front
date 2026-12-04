import { createFileRoute } from "@tanstack/react-router";
import { ListingQueuePage, listingQueueSearch } from "../features/review";
export const Route = createFileRoute("/review/listings")({
  validateSearch: listingQueueSearch,
  component: ListingQueuePage,
});
