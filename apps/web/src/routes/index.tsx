import { createFileRoute } from "@tanstack/react-router";
import { CollectionStrip } from "../features/collections";
import { GaragePage, garageSchema } from "../features/listings";
import { ActiveNotices } from "../features/regions";

export const Route = createFileRoute("/")({
  validateSearch: garageSchema,
  component: () => (
    <GaragePage>
      <ActiveNotices />
      <CollectionStrip />
    </GaragePage>
  ),
});
