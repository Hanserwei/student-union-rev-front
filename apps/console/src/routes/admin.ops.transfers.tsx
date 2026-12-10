import { createFileRoute } from "@tanstack/react-router";
import { TransferCenterPage, transferSearch } from "../features/transfer";

export const Route = createFileRoute("/admin/ops/transfers")({
  validateSearch: transferSearch,
  component: TransferCenterPage,
});
