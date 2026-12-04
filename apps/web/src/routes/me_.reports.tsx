import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { PersonalReportsPage } from "../features/reports";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/me_/reports")({
  beforeLoad: requireMember,
  validateSearch: pagingSchema,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20 })] },
  component: PersonalReportsPage,
});
