import { createFileRoute } from "@tanstack/react-router";
import { ContentEditPage } from "../features/content";

export const Route = createFileRoute("/admin/content/announcements/new")({
  component: () => <ContentEditPage kind="announcements" />,
});
