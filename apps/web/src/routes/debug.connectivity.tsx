import { createFileRoute } from "@tanstack/react-router";
import { ConnectivityPage } from "../features/connectivity";

export const Route = createFileRoute("/debug/connectivity")({ component: ConnectivityPage });
