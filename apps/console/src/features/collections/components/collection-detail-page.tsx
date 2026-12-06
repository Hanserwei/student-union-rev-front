import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Alert, App, Card, Skeleton, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { catalogPageSearch, publishLabels } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { StatusBadge } from "../../../lib/status-badge";
import { collectionDetailOptions, collectionKey, deleteCollection } from "../api/collections";
import { CollectionEditor } from "./collection-editor";

const route = getRouteApi("/admin/collections/$collectionId");

export function CollectionDetailPage(): ReactElement {
  const { collectionId } = route.useParams();
  const { cityCode } = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const { message } = App.useApp();
  const options = collectionDetailOptions(collectionId);
  const query = useQuery(options);
  const [revision, setRevision] = useState(0);

  const refresh = async () => {
    if ((await query.refetch()).isSuccess) setRevision((n) => n + 1);
  };

  if (query.isPending) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 5 }} />
      </Card>
    );
  }
  if (query.isError) return <ProblemNotice error={query.error} onRetry={() => void refresh()} />;

  const detail = query.data;
  const effectiveCity = detail.cityCode ?? cityCode;
  const published = detail.publishStatus === "PUBLISHED";

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <Space size="small" wrap align="center">
          <Typography.Title level={3} className="m-0!">
            {detail.title ?? "编辑专区"}
          </Typography.Title>
          <StatusBadge labels={publishLabels} value={detail.publishStatus} />
        </Space>
      </header>
      <CollectionEditor
        key={`${collectionId}-${revision}`}
        detail={detail}
        cityCode={cityCode}
        onRefresh={() => void refresh()}
        onSaved={async (d) => {
          await client.cancelQueries({ queryKey: options.queryKey });
          client.setQueryData(options.queryKey, (old) => (old ? { ...d, id: collectionId } : old));
          setRevision((n) => n + 1);
          await client.invalidateQueries({ queryKey: [...collectionKey, "queue"] });
        }}
      />
      <Card size="small" title="危险操作">
        <div className="grid gap-3">
          <Alert
            type="warning"
            showIcon
            title="删除专区不可恢复，将移除其标签规则与手工选档配置。已发布的专区须先下架后才能删除。"
          />
          <div>
            <ReasonDialog
              title="删除专区"
              danger
              description={`即将永久删除专区「${detail.title ?? detail.slug ?? collectionId}」（${detail.slug ?? collectionId}），删除后不可恢复。`}
              disabled={published}
              {...(published ? { disabledReason: "请先下架后再删除" } : {})}
              onRefresh={() => void refresh()}
              onConfirm={async (reason) => {
                await deleteCollection(collectionId, effectiveCity, detail.version, reason);
                message.success("已删除专区");
                client.removeQueries({ queryKey: options.queryKey });
                await client.invalidateQueries({ queryKey: collectionKey });
                await navigate({
                  to: "/admin/collections",
                  search: catalogPageSearch.parse({ cityCode: effectiveCity }),
                });
              }}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
