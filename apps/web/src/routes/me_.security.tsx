import { createFileRoute } from "@tanstack/react-router";
import { requireMember, SecurityPage } from "../features/identity";

export const Route = createFileRoute("/me_/security")({
  beforeLoad: requireMember,
  component: SecurityPage,
});
