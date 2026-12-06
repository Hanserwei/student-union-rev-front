import { Link } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";

export function MemberLink({
  userId,
  label,
  displayName,
  username,
}: {
  userId: string | undefined;
  label?: string | undefined;
  displayName?: string | null | undefined;
  username?: string | null | undefined;
}): ReactElement {
  const formattedName =
    displayName && username
      ? `${displayName} @${username}`
      : displayName || (username ? `@${username}` : undefined);
  const primary = label ?? formattedName ?? userId;
  const showSubId = Boolean(userId && (label || formattedName));
  const link = userId ? (
    <Link
      to="/admin/users/$userId"
      params={{ userId }}
      className="break-all font-medium text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
    >
      {primary ?? userId}
    </Link>
  ) : (
    <span>{primary ?? "未提供账号"}</span>
  );
  if (!showSubId) return link;
  return (
    <div className="grid">
      {link}
      <Typography.Text type="secondary" className="font-mono text-xs break-all">
        {userId}
      </Typography.Text>
    </div>
  );
}
