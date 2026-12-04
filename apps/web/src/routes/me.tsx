import { createFileRoute } from "@tanstack/react-router";
import { PreferencesPage } from "../features/regions";

export const Route = createFileRoute("/me")({ component: PreferencesPage });
