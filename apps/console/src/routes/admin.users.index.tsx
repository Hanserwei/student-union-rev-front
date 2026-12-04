import { createFileRoute } from "@tanstack/react-router";
import { UserListPage, userSearch } from "../features/users";

export const Route = createFileRoute("/admin/users/")({
  validateSearch: userSearch,
  component: UserListPage,
});
