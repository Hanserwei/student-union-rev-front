import { createFileRoute } from "@tanstack/react-router";
import { ActivityEditPage } from "../features/incentives";
export const Route = createFileRoute("/admin/incentives/activities/new")({
  component: () => <ActivityEditPage />,
});
