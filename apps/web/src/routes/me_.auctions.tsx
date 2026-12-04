import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { MyAuctions, myAuctionSearch } from "../features/auctions";
import { requireMember } from "../features/identity";

export const Route = createFileRoute("/me_/auctions")({
  beforeLoad: requireMember,
  validateSearch: myAuctionSearch,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20, tab: "ALL" as const })] },
  component: MyAuctions,
});
