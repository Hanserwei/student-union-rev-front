import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ConnectivityPage } from "../features/connectivity";

const contextSearch = z.object({ city: z.string().trim().min(1).optional().catch(undefined) });

export const Route = createFileRoute("/")({
  validateSearch: (search) => contextSearch.parse(search),
  component: ConnectivityPage,
});
