import { createFileRoute } from "@tanstack/react-router";
import { DiscoverPage, discoverSchema } from "../features/content";

export const Route = createFileRoute("/discover")({
  validateSearch: discoverSchema,
  component: DiscoverPage,
});
