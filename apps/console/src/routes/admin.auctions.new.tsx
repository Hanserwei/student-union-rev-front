import { createFileRoute } from "@tanstack/react-router";
import { AuctionNewPage } from "../features/auctions";
export const Route = createFileRoute("/admin/auctions/new")({ component: AuctionNewPage });
