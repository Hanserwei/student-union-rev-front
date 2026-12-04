import type { components } from "@student-union/api-client";
import { formatUtc } from "@student-union/domain";
import { Badge, Button, DatePicker } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { configKey, rankingOptions, settleRanking } from "../api/config";
import { previousUtcDay, type RankingSearch, rankingSearch } from "../schemas/search";
import { ConfirmAction } from "./confirm-action";
import { SpeechSampleDialog } from "./speech-sample-dialog";

interface Props {
  search: RankingSearch;
  onSearch: (next: RankingSearch) => void;
}
export function RankingsPage({ search, onSearch }: Props): ReactElement {
  const query = useQuery(rankingOptions(search)),
    client = useQueryClient();
  const [dialog, setDialog] = useState<"sample" | "settle">();
  const [receipt, setReceipt] = useState<components["schemas"]["RankingSettlement"]>();
  const [sampledDay, setSampledDay] = useState("");
  const past = search.statDate < formatUtc(Date.now(), "yyyy-MM-dd");
  const close = () => setDialog(undefined);
  const eligible = query.data && !query.error && !query.data.settled && past;
  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">发言日榜</h1>
        <Button variant="outline" onClick={() => setDialog("sample")}>
          补录 Telegram 发言采样
        </Button>
      </header>
      <div className="flex flex-wrap items-end gap-4 rounded-lg border bg-card p-4">
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="ranking-stat-date">统计日期（UTC 自然日）</label>
          <DatePicker
            id="ranking-stat-date"
            commitOnBlur
            timeZone="UTC"
            value={search.statDate}
            onValueChange={(value) => {
              close();
              onSearch({ ...search, statDate: value || previousUtcDay(), page: 0 });
            }}
          />
        </div>
        {query.data && !query.error && (
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span>
              参榜人数 <strong>{query.data.participantCount}</strong>
            </span>
            <span>
              <Badge variant={query.data.settled ? "success" : "warning"}>
                {query.data.settled ? "已结算" : "未结算"}
              </Badge>
              {query.data.settledAt && ` · ${formatUtc(query.data.settledAt)} UTC`}
            </span>
            {eligible && <Button onClick={() => setDialog("settle")}>手动补结</Button>}
            {!past && !query.data.settled && (
              <span className="text-muted-foreground">UTC 统计日结束后可补结。</span>
            )}
          </div>
        )}
      </div>
      {receipt && receipt.statDate === search.statDate && (
        <p role="status" className="rounded-md border bg-card p-3 text-sm">
          {receipt.alreadySettled ? "该日已结算，沿用首次结算结果。" : "补结完成。"} 结算人数{" "}
          {receipt.settledCount}
          {receipt.settledAt && ` · 首次结算时间 ${formatUtc(receipt.settledAt)} UTC`}
        </p>
      )}
      {sampledDay && (
        <p role="status" className="text-sm text-muted-foreground">
          已提交 {sampledDay} 的发言采样。
        </p>
      )}
      <DataTable
        rows={query.data?.rankings?.items ?? []}
        error={query.error}
        loading={query.isPending}
        onRetry={() => void query.refetch()}
        rowKey={(r) => r.userId ?? r.rankPosition}
        onReset={() => onSearch(rankingSearch.parse({}))}
        emptyText="该 UTC 日暂无参榜会员"
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: catalogPageCount(query.data?.rankings?.totalElements ?? 0, search.size),
          onChange: (page, size) => onSearch({ ...search, page, size }),
        }}
        columns={[
          { header: "名次", cell: (r) => r.rankPosition },
          {
            header: "会员",
            cell: (r) =>
              r.userId && (
                <Link
                  className="text-primary underline"
                  to="/admin/users/$userId"
                  params={{ userId: r.userId }}
                >
                  {r.userId}
                </Link>
              ),
          },
          { header: "发言数", cell: (r) => r.messageCount },
          { header: "奖励积分", cell: (r) => r.rewardPoints },
        ]}
      />
      {dialog === "settle" && (
        <ConfirmAction
          title="手动补结"
          description={`确认结算 ${search.statDate} UTC 的发言日榜并发放奖励？`}
          confirm="确认补结"
          conflictHint="请核对服务器的 UTC 日期，只有已经结束的统计日可以补结。"
          onClose={close}
          onConfirm={async () => {
            const result = await settleRanking(search.statDate);
            setReceipt({ ...result, statDate: result.statDate ?? search.statDate });
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      {dialog === "sample" && (
        <SpeechSampleDialog
          statDate={search.statDate}
          onClose={close}
          onSaved={async (day) => {
            setSampledDay(day);
            await client.invalidateQueries({ queryKey: configKey });
            close();
          }}
        />
      )}
    </section>
  );
}
