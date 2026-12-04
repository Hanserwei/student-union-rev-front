import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

export function MemberLink({
  userId,
  label,
}: {
  userId: string | undefined;
  label?: string | undefined;
}): ReactElement {
  return userId ? (
    <Link
      to="/admin/users/$userId"
      params={{ userId }}
      className="break-all text-primary underline underline-offset-2"
    >
      {label ?? userId}
    </Link>
  ) : (
    <span>{label ?? "未提供账号"}</span>
  );
}
