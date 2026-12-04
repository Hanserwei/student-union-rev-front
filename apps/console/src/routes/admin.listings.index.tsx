import { createFileRoute } from "@tanstack/react-router";
import { ListingListPage, listingSearch } from "../features/listings";

export const Route = createFileRoute("/admin/listings/")({
  validateSearch: listingSearch,
  component: ListingListPage,
});
