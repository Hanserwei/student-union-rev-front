import { createFileRoute } from "@tanstack/react-router";
import { ContentListPage, contentSearch } from "../features/content";

export const Route = createFileRoute("/admin/content/announcements/")({
  validateSearch: contentSearch,
  component: ContentList,
});

function ContentList() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContentListPage
      kind="announcements"
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
