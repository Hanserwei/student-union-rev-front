import { createFileRoute } from "@tanstack/react-router";
import { AuctionListPage, auctionSearch } from "../features/auctions";
export const Route = createFileRoute("/admin/auctions/")({
  validateSearch: auctionSearch,
  component: AuctionListPage,
});
