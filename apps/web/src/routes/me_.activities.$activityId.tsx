import { createFileRoute } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { ActivityPage } from "../features/incentives";

export const Route = createFileRoute("/me_/activities/$activityId")({
  beforeLoad: requireMember,
  component: ActivityPage,
});
