import { createFileRoute } from "@tanstack/react-router";
import { ForbiddenPage } from "../features/identity";
import { readSession } from "../lib/session";
export const Route = createFileRoute("/forbidden")({
  loader: ({ context }) => readSession(context.queryClient),
  component: () => <ForbiddenPage account={Route.useLoaderData()} />,
});
