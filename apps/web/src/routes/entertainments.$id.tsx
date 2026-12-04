import { createFileRoute } from "@tanstack/react-router";
import { EntertainmentPage } from "../features/content";

export const Route = createFileRoute("/entertainments/$id")({ component: EntertainmentPage });
