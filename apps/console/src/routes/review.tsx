import { createFileRoute } from "@tanstack/react-router";
import { ConsoleShell } from "../app/console-shell";
import { ReviewWorkspace, reviewCitySearch } from "../features/review";
import { requireConsoleUser } from "../lib/admin-guard";

export const Route = createFileRoute("/review")({
  validateSearch: reviewCitySearch,
  beforeLoad: ({ context }) => requireConsoleUser(context.queryClient),
  component: ReviewRoute,
});
function ReviewRoute() {
  return (
    <ConsoleShell session={Route.useRouteContext().session}>
      <ReviewWorkspace />
    </ConsoleShell>
  );
}
