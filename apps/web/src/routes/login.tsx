import { createFileRoute } from "@tanstack/react-router";
import { LoginPage, loginSearch } from "../features/identity";

export const Route = createFileRoute("/login")({
  validateSearch: loginSearch,
  component: () => <LoginPage {...Route.useSearch()} />,
});
