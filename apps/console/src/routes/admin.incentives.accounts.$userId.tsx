import { createFileRoute } from "@tanstack/react-router";
import { AccountPage, accountSearch } from "../features/incentives";

export const Route = createFileRoute("/admin/incentives/accounts/$userId")({
  validateSearch: accountSearch,
  remountDeps: ({ params }) => params.userId,
  component: AccountPage,
});
