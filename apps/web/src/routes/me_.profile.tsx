import { createFileRoute } from "@tanstack/react-router";
import { EditProfilePage, requireMember } from "../features/identity";

export const Route = createFileRoute("/me_/profile")({
  beforeLoad: requireMember,
  component: EditProfilePage,
});
