import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Alert, Button, Card, Skeleton, Space, Tabs, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingDetailOptions, listingKey } from "../api/queries";
import { ListingEditor } from "./listing-editor";
import { ListingOperations } from "./listing-operations";
import { MemberMedia } from "./member-media";

const route = getRouteApi("/admin/listings/$listingId");

export function ListingDetailPage(): ReactElement {
  const { listingId } = route.useParams();
  const { cityCode, tab } = route.useSearch();
  const client = useQueryClient();
  const options = listingDetailOptions(listingId, cityCode);
  const query = useQuery(options);
  const [revision, setRevision] = useState(0);
  const [receipt, setReceipt] = useState<{ id: string; version: number }>();

  const refresh = async () => {
    const result = await query.refetch();
    if (result.isSuccess) setRevision((n) => n + 1);
  };

  if (query.isPending) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }
  if (query.isError) return <ProblemNotice error={query.error} onRetry={() => void refresh()} />;

  const detail = query.data;

  async function changed(result: { version: number }): Promise<void> {
    // 写回执只有版本，没有完整资料。读取到至少该版本的明细前暂停编辑，避免用新版本覆盖旧字段。
    setReceipt({ id: listingId, version: result.version });
    await client.invalidateQueries({ queryKey: listingKey });
    setRevision((n) => n + 1);
  }

  if (receipt?.id === listingId && detail.version < receipt.version) {
    if (query.isFetching) {
      return (
        <div role="status" aria-label="正在刷新档案">
          <Card>
            <Skeleton active paragraph={{ rows: 6 }} />
          </Card>
        </div>
      );
    }
    return (
      <section role="status">
        <Alert
          type="info"
          showIcon
          title={`已保存版本 ${receipt.version}，请刷新最新资料后继续。`}
          action={
            <Button size="small" autoInsertSpace={false} onClick={() => void refresh()}>
              重新加载最新版本
            </Button>
          }
        />
      </section>
    );
  }

  const props = {
    listingId,
    detail,
    cityCode: detail.cityCode ?? cityCode,
    refresh: () => void refresh(),
    onChanged: changed,
  };

  const tabItems = (
    [
      ["profile", "档案资料"],
      ["operations", "运营操作"],
      ["media", "会员实拍"],
    ] as const
  ).map(([key, label]) => ({
    key,
    label: (
      <Link
        to="/admin/listings/$listingId"
        params={{ listingId }}
        search={{ cityCode, tab: key }}
        className="text-inherit"
      >
        {label}
      </Link>
    ),
  }));

  return (
    <div className="grid min-w-0 gap-4">
      <header className="grid gap-1">
        <Typography.Title level={3} className="m-0!">
          {detail.displayCode} · {detail.stageName ?? "档案详情"}
        </Typography.Title>
        <Space size="small" wrap>
          {detail.cityCode && <Tag variant="filled">{detail.cityCode}</Tag>}
          <Tag variant="filled" color="processing" className="tabular-nums">
            版本 {detail.version}
          </Tag>
        </Space>
      </header>
      <Tabs activeKey={tab} items={tabItems} className="[&_.ant-tabs-nav]:mb-0!" />
      {tab === "profile" ? (
        <ListingEditor
          key={`${listingId}-${revision}`}
          cityCode={props.cityCode}
          detail={detail}
          onRefresh={props.refresh}
          onSaved={changed}
        />
      ) : tab === "operations" ? (
        <ListingOperations key={`${listingId}-${revision}`} {...props} />
      ) : (
        <MemberMedia key={`${listingId}-${revision}`} {...props} />
      )}
    </div>
  );
}
