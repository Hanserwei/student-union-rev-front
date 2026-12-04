import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/review/")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/review/listings", search });
  },
});
