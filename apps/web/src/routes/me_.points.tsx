import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { PointsPage } from "../features/incentives";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/me_/points")({
  beforeLoad: requireMember,
  validateSearch: pagingSchema,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20 })] },
  component: PointsPage,
});
