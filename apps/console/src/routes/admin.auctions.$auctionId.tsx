import { createFileRoute } from "@tanstack/react-router";
import { AuctionDetailPage, activitySearch } from "../features/auctions";
export const Route = createFileRoute("/admin/auctions/$auctionId")({
  validateSearch: activitySearch,
  component: AuctionDetailPage,
});
