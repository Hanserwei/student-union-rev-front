import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/faqs/$id")({
  component: () => <ContentEditPage kind="faqs" id={Route.useParams().id} />,
});
