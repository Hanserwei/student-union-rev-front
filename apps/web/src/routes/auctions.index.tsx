import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { AuctionLobby, lobbySearch } from "../features/auctions";
import { requireMember } from "../features/identity";

export const Route = createFileRoute("/auctions/")({
  beforeLoad: requireMember,
  validateSearch: lobbySearch,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20, tab: "ACTIVE" as const })] },
  component: AuctionLobby,
});
