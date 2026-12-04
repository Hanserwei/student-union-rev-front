import { createFileRoute } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { RankingPage } from "../features/incentives";

export const Route = createFileRoute("/me_/ranking")({
  beforeLoad: requireMember,
  component: RankingPage,
});
