import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "../features/incentives";
export const Route = createFileRoute("/admin/incentives/tasks")({ component: () => <TasksPage /> });
