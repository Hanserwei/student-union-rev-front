import { createFileRoute } from "@tanstack/react-router";
import { AuctionDetailPage } from "../features/auctions";
import { requireMember } from "../features/identity";

export const Route = createFileRoute("/auctions/$auctionId")({
  beforeLoad: requireMember,
  component: AuctionDetailPage,
});
