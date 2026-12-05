import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Card, Skeleton, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { publishLabels } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { StatusBadge } from "../../../lib/status-badge";
import { collectionDetailOptions, collectionKey } from "../api/collections";
import { CollectionEditor } from "./collection-editor";

const route = getRouteApi("/admin/collections/$collectionId");

export function CollectionDetailPage(): ReactElement {
  const { collectionId } = route.useParams();
  const { cityCode } = route.useSearch();
  const client = useQueryClient();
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

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <Typography.Title level={3} className="m-0!">
          {query.data.title ?? "编辑专区"}
        </Typography.Title>
        <Space size="small" wrap>
          <StatusBadge labels={publishLabels} value={query.data.publishStatus} />
          <Tag variant="filled" color="processing" className="tabular-nums">
            版本 {query.data.version}
          </Tag>
        </Space>
      </header>
      <CollectionEditor
        key={`${collectionId}-${revision}`}
        detail={query.data}
        cityCode={cityCode}
        onRefresh={() => void refresh()}
        onSaved={async (d) => {
          await client.cancelQueries({ queryKey: options.queryKey });
          client.setQueryData(options.queryKey, (old) => (old ? { ...d, id: collectionId } : old));
          setRevision((n) => n + 1);
          await client.invalidateQueries({ queryKey: [...collectionKey, "queue"] });
        }}
      />
    </div>
  );
}
