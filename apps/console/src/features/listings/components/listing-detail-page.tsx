import { Button, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingDetailOptions, listingKey } from "../api/queries";
import { ListingEditor } from "./listing-editor";
import { ListingOperations } from "./listing-operations";
import { MemberMedia } from "./member-media";

const route = getRouteApi("/admin/listings/$listingId");
export function ListingDetailPage(): ReactElement {
  const { listingId } = route.useParams(),
    { cityCode, tab } = route.useSearch();
  const client = useQueryClient();
  const options = listingDetailOptions(listingId, cityCode);
  const query = useQuery(options);
  const [revision, setRevision] = useState(0);
  const [receipt, setReceipt] = useState<{ id: string; version: number }>();
  const refresh = async () => {
    const r = await query.refetch();
    if (r.isSuccess) setRevision((n) => n + 1);
  };
  if (query.isPending) return <Skeleton className="h-72" />;
  if (query.isError) return <ProblemNotice error={query.error} onRetry={() => void refresh()} />;
  const detail = query.data;
  async function changed(result: { version: number }): Promise<void> {
    // 写回执只有版本，没有完整资料。读取到至少该版本的明细前暂停编辑，避免用新版本覆盖旧字段。
    setReceipt({ id: listingId, version: result.version });
    await client.invalidateQueries({ queryKey: listingKey });
    setRevision((n) => n + 1);
  }
  if (receipt?.id === listingId && detail.version < receipt.version) {
    if (query.isFetching) return <Skeleton aria-label="正在刷新档案" className="h-72" />;
    return (
      <section
        role="status"
        className="grid justify-items-start gap-2 rounded-xl border border-border bg-card p-4"
      >
        已保存版本 {receipt.version}，请刷新最新资料后继续。
        <Button onClick={() => void refresh()}>重新加载最新版本</Button>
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
  return (
    <div className="grid min-w-0 gap-4">
      <header>
        <h1 className="text-xl font-semibold">
          {detail.displayCode} · {detail.stageName ?? "档案详情"}
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {detail.cityCode} · 版本 {detail.version}
        </p>
      </header>
      <nav aria-label="档案管理" className="flex gap-2 border-b border-border">
        {(
          [
            ["profile", "档案资料"],
            ["operations", "运营操作"],
            ["media", "会员实拍"],
          ] as const
        ).map(([item, label]) => (
          <Link
            className={tab === item ? "border-b-2 border-primary p-2 text-primary" : "p-2"}
            key={item}
            to="/admin/listings/$listingId"
            params={{ listingId }}
            search={{ cityCode, tab: item }}
          >
            {label}
          </Link>
        ))}
      </nav>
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
