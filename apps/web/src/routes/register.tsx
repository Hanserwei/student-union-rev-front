import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage, registerSearch } from "../features/identity";

export const Route = createFileRoute("/register")({
  validateSearch: registerSearch,
  component: () => <RegisterPage {...Route.useSearch()} />,
});
