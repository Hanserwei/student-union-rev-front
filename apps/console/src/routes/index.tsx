import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { OverviewPage } from "../features/connectivity";

const accessSearch = z.object({
  access: z.enum(["denied", "session"]).optional().catch(undefined),
});

export const Route = createFileRoute("/")({
  validateSearch: (search) => accessSearch.parse(search),
  component: OverviewPage,
});
