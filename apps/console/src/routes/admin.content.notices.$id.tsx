import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/notices/$id")({
  component: () => <ContentEditPage kind="notices" id={Route.useParams().id} />,
});
