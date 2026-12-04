import { createFileRoute } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { BadgesPage } from "../features/incentives";

export const Route = createFileRoute("/me_/badges")({
  beforeLoad: requireMember,
  component: BadgesPage,
});
