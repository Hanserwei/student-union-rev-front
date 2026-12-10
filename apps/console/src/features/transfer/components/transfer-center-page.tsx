import { getRouteApi } from "@tanstack/react-router";
import { Card, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { TransferCenterContent } from "./transfer-center-content";

const route = getRouteApi("/admin/ops/transfers");

/** 管理端独立「导入导出任务中心」页面（URL 查询参数持久化状态筛选与分页）。 */
export function TransferCenterPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { session } = route.useRouteContext();
  const [highlightJobId, setHighlightJobId] = useState<string | null>(null);

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          导入导出任务中心
        </Typography.Title>
      </header>
      <Card size="small">
        <TransferCenterContent
          search={search}
          currentUserId={session.userId}
          highlightJobId={highlightJobId}
          onSearchChange={(patch, replace = false) =>
            void navigate({
              search: (prev) => ({ ...prev, ...patch }),
              replace,
            })
          }
          onJobHighlighted={setHighlightJobId}
        />
      </Card>
    </section>
  );
}
