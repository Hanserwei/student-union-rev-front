import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/notices/new")({
  component: () => <ContentEditPage kind="notices" />,
});
