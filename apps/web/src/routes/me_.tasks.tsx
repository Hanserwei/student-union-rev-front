import { createFileRoute } from "@tanstack/react-router";
import { requireMember } from "../features/identity";
import { TasksPage } from "../features/incentives";

export const Route = createFileRoute("/me_/tasks")({
  beforeLoad: requireMember,
  component: TasksPage,
});
