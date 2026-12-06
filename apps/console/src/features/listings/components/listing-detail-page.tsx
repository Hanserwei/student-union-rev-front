import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Alert, App, Button, Card, Skeleton, Tabs, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingDetailOptions, listingKey } from "../api/queries";
import { listingDetailSearch, listingSearch } from "../schemas/search";
import { ListingEditor } from "./listing-editor";
import { ListingOperations } from "./listing-operations";
import { MemberMedia } from "./member-media";

const route = getRouteApi("/admin/listings/$listingId");

export function ListingDetailPage(): ReactElement {
  const { listingId } = route.useParams();
  const navigate = route.useNavigate();
  const { cityCode, tab } = route.useSearch();
  const client = useQueryClient();
  const { message } = App.useApp();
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
          title="资料已保存，请刷新最新资料后继续。"
          action={
            <Button size="small" autoInsertSpace={false} onClick={() => void refresh()}>
              重新加载最新版本
            </Button>
          }
        />
      </section>
    );
  }

  async function deleted(): Promise<void> {
    message.success("已删除档案");
    // 先移除详情缓存，避免失效列表与统计时触发对已删详情的 404 重取。
    client.removeQueries({ queryKey: options.queryKey });
    await client.invalidateQueries({ queryKey: listingKey });
    await navigate({
      to: "/admin/listings",
      search: listingSearch.parse({ cityCode: detail.cityCode ?? cityCode }),
    });
  }

  const props = {
    listingId,
    detail,
    cityCode: detail.cityCode ?? cityCode,
    refresh: () => void refresh(),
    onChanged: changed,
    onDeleted: deleted,
  };

  const editorKey = `${listingId}-${revision}`;
  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center gap-2">
        <Typography.Title level={3} className="m-0!">
          {detail.displayCode} · {detail.stageName ?? "档案详情"}
        </Typography.Title>
        {detail.cityCode && <Tag variant="filled">{detail.cityCode}</Tag>}
      </header>
      <Tabs
        activeKey={tab}
        destroyOnHidden
        onChange={(key) =>
          void navigate({ search: { cityCode, tab: listingDetailSearch.shape.tab.parse(key) } })
        }
        items={[
          {
            key: "profile",
            label: "档案资料",
            children: (
              <ListingEditor
                key={editorKey}
                cityCode={props.cityCode}
                detail={detail}
                onRefresh={props.refresh}
                onSaved={changed}
              />
            ),
          },
          {
            key: "operations",
            label: "运营操作",
            children: <ListingOperations key={editorKey} {...props} />,
          },
          { key: "media", label: "会员实拍", children: <MemberMedia key={editorKey} {...props} /> },
        ]}
      />
    </div>
  );
}
