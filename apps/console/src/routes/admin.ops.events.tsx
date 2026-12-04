import { createFileRoute } from "@tanstack/react-router";
import { EventsPage, eventSearch } from "../features/ops";

export const Route = createFileRoute("/admin/ops/events")({
  validateSearch: eventSearch,
  component: EventsPage,
});
