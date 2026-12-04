import { createFileRoute } from "@tanstack/react-router";
import { ActivitiesPage, activitySearch } from "../features/incentives";
export const Route = createFileRoute("/admin/incentives/activities/")({
  validateSearch: activitySearch,
  component: Page,
});
function Page() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  return (
    <ActivitiesPage
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
