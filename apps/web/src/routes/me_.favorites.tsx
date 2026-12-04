import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { FavoritesPage, requireMember } from "../features/identity";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/me_/favorites")({
  beforeLoad: requireMember,
  validateSearch: pagingSchema,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20 })] },
  component: FavoritesPage,
});
