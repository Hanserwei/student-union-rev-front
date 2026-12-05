import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Card, Skeleton, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { activityOptions, configKey } from "../api/config";
import { ActivityEditor } from "./activity-editor";

export function ActivityEditPage({ id }: { id?: string }): ReactElement {
  const query = useQuery(activityOptions(id ?? ""));
  const client = useQueryClient();
  const navigate = useNavigate();
  const [generation, setGeneration] = useState(0);
  const saved = async () => {
    await client.invalidateQueries({ queryKey: configKey, refetchType: "none" });
    await navigate({ to: "/admin/incentives/activities", search: {} });
  };

  return (
    <section className="grid min-w-0 gap-4">
      <header className="flex items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          {id ? "编辑活动" : "新建活动"}
        </Typography.Title>
        <Link
          className="text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
          to="/admin/incentives/activities"
          search={{}}
        >
          返回活动列表
        </Link>
      </header>
      {!id ? (
        <ActivityEditor key="new" onSaved={saved} />
      ) : query.isError ? (
        <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data && query.isFetchedAfterMount ? (
        <ActivityEditor
          key={id + generation}
          existing={{ id, row: query.data }}
          onSaved={saved}
          onRefresh={async () => {
            if ((await query.refetch()).isSuccess) setGeneration((v) => v + 1);
          }}
        />
      ) : (
        <Card size="small">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      )}
    </section>
  );
}
