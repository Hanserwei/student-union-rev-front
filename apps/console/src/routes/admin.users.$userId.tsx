import { createFileRoute } from "@tanstack/react-router";
import { UserDetailPage } from "../features/users";

export const Route = createFileRoute("/admin/users/$userId")({
  component: UserDetailPage,
});
