import { createFileRoute } from "@tanstack/react-router";
import { ReferralListPage, referralSearch } from "../features/users";

export const Route = createFileRoute("/admin/referrals")({
  validateSearch: referralSearch,
  component: ReferralListPage,
});
