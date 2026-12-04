import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/faqs/new")({
  component: () => <ContentEditPage kind="faqs" />,
});
