import { createFileRoute } from "@tanstack/react-router";
import { SearchPage, searchSchema } from "../features/listings";

export const Route = createFileRoute("/search")({
  validateSearch: searchSchema,
  component: SearchPage,
});
