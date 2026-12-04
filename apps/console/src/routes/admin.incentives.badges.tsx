import { createFileRoute } from "@tanstack/react-router";
import { BadgesPage } from "../features/incentives";
export const Route = createFileRoute("/admin/incentives/badges")({
  component: () => <BadgesPage />,
});
