import { createFileRoute } from "@tanstack/react-router";
import { RankingsPage, rankingSearch } from "../features/incentives";
export const Route = createFileRoute("/admin/incentives/rankings")({
  validateSearch: rankingSearch,
  component: Page,
});
function Page() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  return (
    <RankingsPage
      key={search.statDate}
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
