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
      className="break-all font-medium text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
    >
      {label ?? userId}
    </Link>
  ) : (
    <span>{label ?? "未提供账号"}</span>
  );
}
