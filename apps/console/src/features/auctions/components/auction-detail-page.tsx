import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Alert, App, Button, Card, Skeleton, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { StatusBadge } from "../../../lib/status-badge";
import { reviseAuction } from "../api/mutations";
import type { AuctionDetail } from "../api/queries";
import { auctionDetailOptions, auctionKey } from "../api/queries";
import { useAuctionClock } from "../hooks/use-auction-clock";
import { auctionFields } from "../schemas/editor";
import { statusLabels } from "../schemas/search";
import { AuctionActions } from "./auction-actions";
import { AuctionEditor } from "./auction-editor";
import { AuctionOverview } from "./auction-overview";
import { AuctionRecords } from "./auction-records";

const route = getRouteApi("/admin/auctions/$auctionId");
type Detail = AuctionDetail;

function revisionRestriction(detail: Detail, now: number): string {
  if (detail.status === "SETTLED" || detail.status === "CANCELLED") return "场次已关闭，资料只读。";
  if (detail.bidCount > 0) return "已有会员出价，场次资料只读。";
  if (
    detail.status === "SCHEDULED" ||
    (detail.status === "ACTIVE" && now < Date.parse(detail.startsAt ?? ""))
  )
    return "";
  return "场次已开拍或状态不可确认，资料只读。";
}

function DetailWorkspace({ auctionId }: { auctionId: string }): ReactElement {
  const cache = useQueryClient();
  const navigate = route.useNavigate();
  const { message } = App.useApp();
  const options = auctionDetailOptions(auctionId);
  const query = useQuery(options);
  // 进入编辑时锁定读取的资料及版本，后台刷新不应将旧草稿绑定到新版本。
  const [draft, setDraft] = useState<Detail | null>(null);
  const now = useAuctionClock(
    [query.data?.startsAt, query.data?.effectiveEndsAt, query.data?.scheduledEndsAt],
    query.data?.serverOffset ?? 0,
  );
  const refresh = () => cache.invalidateQueries({ queryKey: auctionKey });
  if (query.isPending)
    return (
      <Card size="small">
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  if (query.isError)
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  const detail = query.data;
  const restricted = revisionRestriction(detail, now);

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Space size={8} wrap align="center">
          <Typography.Title level={3} className="m-0!">
            {detail.title ?? "竞拍场次详情"}
          </Typography.Title>
          <StatusBadge labels={statusLabels} value={detail.status} />
        </Space>
        {!restricted && !draft && (
          <Button autoInsertSpace={false} onClick={() => setDraft(detail)}>
            修订场次
          </Button>
        )}
      </header>
      <AuctionActions
        auctionId={auctionId}
        now={now}
        detail={detail}
        refresh={refresh}
        onDeleted={async () => {
          message.success("已删除竞拍场次");
          cache.removeQueries({ queryKey: options.queryKey });
          await cache.invalidateQueries({ queryKey: auctionKey });
          await navigate({ to: "/admin/auctions", search: {} });
        }}
      />
      {restricted && <Alert type="info" showIcon title={restricted} />}
      {draft && !restricted ? (
        <AuctionEditor
          detail={draft}
          onClose={() => setDraft(null)}
          onRefresh={() => {
            setDraft(null);
            void refresh();
          }}
          onSave={async (value) => {
            await reviseAuction(auctionId, {
              ...auctionFields(value),
              expectedVersion: draft.version,
            });
            setDraft(null);
            await refresh();
          }}
        />
      ) : (
        <AuctionOverview detail={detail} />
      )}
      <AuctionRecords auctionId={auctionId} />
    </section>
  );
}

export function AuctionDetailPage(): ReactElement {
  const { auctionId } = route.useParams();
  return <DetailWorkspace key={auctionId} auctionId={auctionId} />;
}
