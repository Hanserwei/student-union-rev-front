import { createFileRoute } from "@tanstack/react-router";
import { MediaPage, mediaSearch } from "../features/ops";

export const Route = createFileRoute("/admin/ops/media")({
  validateSearch: mediaSearch,
  component: MediaPage,
});
