import { createFileRoute } from "@tanstack/react-router";
import { ContentListPage, contentSearch } from "../features/content";

export const Route = createFileRoute("/admin/content/entertainments/")({
  validateSearch: contentSearch,
  component: ContentList,
});

function ContentList() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContentListPage
      kind="entertainments"
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
