import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { InvitesPage, requireMember } from "../features/identity";
import { pagingSchema } from "../lib/paging";

export const Route = createFileRoute("/me_/invites")({
  beforeLoad: requireMember,
  validateSearch: pagingSchema,
  search: { middlewares: [stripSearchParams({ page: 0, size: 20 })] },
  component: InvitesPage,
});
