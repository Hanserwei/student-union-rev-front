import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/announcements/$id")({
  component: () => <ContentEditPage kind="announcements" id={Route.useParams().id} />,
});
