import { createFileRoute } from "@tanstack/react-router";
import { LegacyListingPage } from "../features/listings";

export const Route = createFileRoute("/listings/legacy/$cityCode/$displayCode")({
  component: LegacyListingPage,
});
