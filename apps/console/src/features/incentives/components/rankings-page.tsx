import type { components } from "@student-union/api-client";
import { formatUtc } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Form, Input, Space, Statistic, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { type BatchOperationResult, BatchResultModal } from "../../../lib/batch";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { DataTable } from "../../../lib/data-table";
import { ConsoleDatePicker } from "../../../lib/date-picker";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { useTransferDrawer } from "../../transfer";
import { MemberLink } from "../../users";
import { configKey, rankingOptions, settleRanking } from "../api/config";
import { previousUtcDay, type RankingSearch, rankingSearch } from "../schemas/search";
import { ConfirmAction } from "./confirm-action";
import { RankingBatchSettleDialog } from "./ranking-batch-settle-dialog";
import { SpeechSampleBatchDialog } from "./speech-sample-batch-dialog";
import { SpeechSampleDialog } from "./speech-sample-dialog";

interface Props {
  search: RankingSearch;
  onSearch: (next: RankingSearch) => void;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

export function RankingsPage({ search, onSearch }: Props): ReactElement {
  const query = useQuery(rankingOptions(search));
  const client = useQueryClient();
  const openTransferDrawer = useTransferDrawer((state) => state.openDrawer);
  const [dialog, setDialog] = useState<"sample" | "batch-sample" | "settle" | "batch-settle">();
  const [receipt, setReceipt] = useState<components["schemas"]["RankingSettlement"]>();
  const [sampledDay, setSampledDay] = useState("");
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);
  // 日榜按 UTC 自然日结算，仅已结束的 UTC 统计日允许手动补结。
  const past = search.statDate < formatUtc(Date.now(), "yyyy-MM-dd");
  const close = () => setDialog(undefined);
  const eligible = query.data && !query.error && !query.data.settled && past;

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          发言日榜
        </Typography.Title>
        <Space size="small" wrap>
          <CsvExportButton
            request={{
              path: "/api/v1/admin/incentives/rankings/{statDate}/export",
              pathParams: { statDate: search.statDate },
              query: { q: search.q ?? null },
              fallbackFilename: defaultCsvFilename(`rankings-${search.statDate}`),
            }}
          />
          <Button autoInsertSpace={false} onClick={() => setDialog("sample")}>
            补录 Telegram 发言采样
          </Button>
          <Button autoInsertSpace={false} onClick={() => setDialog("batch-sample")}>
            批量补录采样
          </Button>
          <Button
            autoInsertSpace={false}
            onClick={() => openTransferDrawer({ tab: "import", importDataset: "speech-samples" })}
          >
            异步大文件导入
          </Button>
          <Button autoInsertSpace={false} onClick={() => setDialog("batch-settle")}>
            批量补结历史日榜
          </Button>
        </Space>
      </header>
      <Card size="small">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <Form.Item
              layout="vertical"
              label="统计日期（UTC 自然日）"
              htmlFor="ranking-stat-date"
              className="mb-0! w-56"
            >
              <ConsoleDatePicker
                id="ranking-stat-date"
                dateOnly
                commitOnBlur
                timeZone="UTC"
                value={search.statDate}
                onValueChange={(value) => {
                  close();
                  onSearch({ ...search, statDate: value || previousUtcDay(), page: 0 });
                }}
              />
            </Form.Item>
            <Form.Item
              layout="vertical"
              label="会员搜索"
              htmlFor="ranking-member-search"
              className="mb-0! w-56"
            >
              <Input.Search
                key={search.q ?? ""}
                id="ranking-member-search"
                defaultValue={search.q ?? ""}
                allowClear
                placeholder="输入会员用户名"
                onSearch={(value) => {
                  const next = value.trim() || undefined;
                  if (next !== search.q) onSearch({ ...search, q: next, page: 0 });
                }}
                onBlur={(event) => {
                  const next = event.currentTarget.value.trim() || undefined;
                  if (next !== search.q) onSearch({ ...search, q: next, page: 0 });
                }}
              />
            </Form.Item>
          </div>
          {query.data && !query.error && (
            <Space size={24} wrap align="center">
              <Statistic
                title="参榜人数"
                value={query.data.participantCount}
                formatter={(raw) => String(raw)}
                classNames={{ content: "tabular-nums" }}
              />
              <Space size={8} wrap align="center">
                <Tag
                  variant="filled"
                  color={query.data.settled ? "success" : "warning"}
                  className="m-0!"
                >
                  {query.data.settled ? "已结算" : "未结算"}
                </Tag>
                {query.data.settledAt && (
                  <Typography.Text type="secondary" className="text-sm tabular-nums">
                    {formatUtc(query.data.settledAt)} UTC
                  </Typography.Text>
                )}
              </Space>
              {eligible && (
                <Button type="primary" autoInsertSpace={false} onClick={() => setDialog("settle")}>
                  手动补结
                </Button>
              )}
              {!past && !query.data.settled && (
                <Typography.Text type="secondary" className="text-sm">
                  UTC 统计日结束后可补结。
                </Typography.Text>
              )}
            </Space>
          )}
        </div>
      </Card>
      {receipt && receipt.statDate === search.statDate && (
        <Alert
          role="status"
          type="success"
          showIcon
          title={
            <>
              {receipt.alreadySettled ? "该日已结算，沿用首次结算结果。" : "补结完成。"} 结算人数{" "}
              {receipt.settledCount}
              {receipt.settledAt && ` · 首次结算时间 ${formatUtc(receipt.settledAt)} UTC`}
            </>
          }
        />
      )}
      {sampledDay && (
        <Alert role="status" type="info" showIcon title={`已提交 ${sampledDay} 的发言采样。`} />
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
          totalElements: query.data?.rankings?.totalElements,
          revalidating: query.fetchStatus !== "idle",
          onChange: (page, size) => onSearch({ ...search, page, size }),
        }}
        columns={[
          { header: "名次", cell: (r) => r.rankPosition },
          {
            header: "会员",
            cell: (r) => (
              <MemberLink userId={r.userId} {...(r.username ? { label: r.username } : {})} />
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
      {dialog === "batch-sample" && (
        <SpeechSampleBatchDialog
          defaultStatDate={search.statDate}
          onClose={close}
          onCompleted={async (result, labels) => {
            setFeedback({ actionLabel: "批量补录发言采样", result, labels });
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      {dialog === "batch-settle" && (
        <RankingBatchSettleDialog
          defaultStatDate={search.statDate}
          onClose={close}
          onCompleted={async (result, labels) => {
            setFeedback({ actionLabel: "批量补结历史日榜", result, labels });
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
      />
    </section>
  );
}
