import { createFileRoute } from "@tanstack/react-router";
import { TagsPage, tagsSearch } from "../features/tags";
export const Route = createFileRoute("/admin/tags")({
  validateSearch: tagsSearch,
  component: TagsPage,
});
