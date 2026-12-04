import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementPage } from "../features/content";

export const Route = createFileRoute("/announcements/$id")({ component: AnnouncementPage });
