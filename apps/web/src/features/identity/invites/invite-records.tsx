import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";

export function InviteRecords({
  items,
}: {
  items: components["schemas"]["InviteRecord"][];
}): ReactElement {
  return (
    <ul className="divide-y divide-border rounded-2xl bg-surface-subtle">
      {items.map((record, index) => (
        <li
          key={`${record.createdAt ?? ""}-${record.maskedDisplayName ?? ""}-${index}`}
          className="space-y-2 px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 truncate font-medium">
              {record.maskedDisplayName || "受邀会员"}
            </span>
            <Badge variant={record.telegramBound ? "success" : "warning"}>
              {record.telegramBound ? "已绑定 Telegram" : "待绑定 Telegram"}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
            {record.createdAt && (
              <time dateTime={record.createdAt}>
                注册于 {formatLocal(record.createdAt, undefined, "yyyy-MM-dd HH:mm")}
              </time>
            )}
            {record.qualifiedAt && (
              <time dateTime={record.qualifiedAt}>
                生效于 {formatLocal(record.qualifiedAt, undefined, "yyyy-MM-dd HH:mm")}
              </time>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
