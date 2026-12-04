import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/entertainments/$id")({
  component: () => <ContentEditPage kind="entertainments" id={Route.useParams().id} />,
});
