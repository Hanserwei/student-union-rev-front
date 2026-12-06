import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Alert, App, Card, Skeleton, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { activityOptions, configKey, deleteActivity } from "../api/config";
import { activityLabels } from "../schemas/search";
import { ActivityEditor } from "./activity-editor";

export function ActivityEditPage({ id }: { id?: string }): ReactElement {
  const options = activityOptions(id ?? "");
  const query = useQuery(options);
  const client = useQueryClient();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [generation, setGeneration] = useState(0);
  const saved = async () => {
    await client.invalidateQueries({ queryKey: configKey, refetchType: "none" });
    await navigate({ to: "/admin/incentives/activities", search: {} });
  };
  const refresh = async () => {
    if ((await query.refetch()).isSuccess) setGeneration((v) => v + 1);
  };
  const published = query.data?.publishStatus === "PUBLISHED";

  return (
    <section className="grid min-w-0 gap-4">
      <header className="flex items-center justify-between gap-2">
        <Space size="small" wrap align="center">
          <Typography.Title level={3} className="m-0!">
            {id ? "编辑活动" : "新建活动"}
          </Typography.Title>
          {id && query.data?.publishStatus && (
            <Tag variant="filled" color={published ? "success" : "default"} className="m-0!">
              {activityLabels[query.data.publishStatus]}
            </Tag>
          )}
        </Space>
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
        <>
          <ActivityEditor
            key={id + generation}
            existing={{ id, row: query.data }}
            onSaved={saved}
            onRefresh={refresh}
          />
          <Card size="small" title="危险操作">
            <div className="grid gap-3">
              <Alert
                type="warning"
                showIcon
                title="删除限时活动不可恢复，已发布的活动须先归档后才可删除。"
              />
              <div>
                <ReasonDialog
                  title="删除活动"
                  danger
                  description={`即将永久删除限时活动「${query.data.title ?? id}」，删除后不可恢复。`}
                  disabled={published}
                  {...(published ? { disabledReason: "请先归档后再删除" } : {})}
                  onRefresh={() => void refresh()}
                  onConfirm={async (reason) => {
                    await deleteActivity(id, query.data.version, reason);
                    message.success("已删除活动");
                    client.removeQueries({ queryKey: options.queryKey });
                    await client.invalidateQueries({ queryKey: configKey });
                    await navigate({ to: "/admin/incentives/activities", search: {} });
                  }}
                />
              </div>
            </div>
          </Card>
        </>
      ) : (
        <Card size="small">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      )}
    </section>
  );
}
