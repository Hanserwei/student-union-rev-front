import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Alert, Button, Card, Col, Row, Skeleton, Statistic, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../../lib/problem-notice";
import { clearConsoleCache } from "../../../../lib/session";
import { accountKey, accountOptions, type Receipt } from "../api/account";
import { AccountLedgers } from "./account-ledgers";
import { AdjustmentDialog } from "./adjustment-dialog";

const route = getRouteApi("/admin/incentives/accounts/$userId");

export function AccountPage(): ReactElement {
  const { userId } = route.useParams();
  const account = useQuery(accountOptions(userId));
  const client = useQueryClient();
  const navigate = route.useNavigate();
  const [receipt, setReceipt] = useState<Receipt>();
  const [draft, setDraft] = useState<number | null>(null);

  const metrics = account.data
    ? ([
        ["可用积分", account.data.availablePoints],
        ["冻结积分", account.data.frozenPoints],
        ["信誉分", account.data.reputationScore],
        ["已通过报告", account.data.approvedReportCount],
      ] as const)
    : [];

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="m-0!">
            会员双账本
          </Typography.Title>
          <Link
            className="break-all text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
            to="/admin/users/$userId"
            params={{ userId }}
          >
            会员治理详情 · {userId}
          </Link>
        </div>
        <Button
          type="primary"
          autoInsertSpace={false}
          data-tour="incentive-adjust-trigger"
          disabled={!account.isSuccess}
          onClick={() => setDraft(0)}
        >
          人工调账
        </Button>
      </header>
      {account.isError ? (
        <ProblemNotice error={account.error} onRetry={() => void account.refetch()} />
      ) : account.isPending ? (
        <Card size="small">
          <Skeleton active paragraph={{ rows: 2 }} />
        </Card>
      ) : (
        <Card size="small" data-tour="incentive-account-summary">
          <Row gutter={[12, 12]}>
            {metrics.map(([label, value]) => (
              <Col key={label} xs={12} sm={6}>
                {/* 使用自定义 formatter 透传原始字符串，防止超安全整数（int64）在千分位格式化时丢精度。 */}
                <Statistic
                  title={label}
                  value={value}
                  formatter={(raw) => String(raw)}
                  classNames={{ content: "tabular-nums" }}
                />
              </Col>
            ))}
          </Row>
        </Card>
      )}
      {receipt && (
        <Alert
          role="status"
          type="success"
          showIcon
          title="调账已入账"
          description={
            <div className="grid gap-1">
              <div>
                分录 ID <code className="break-all">{receipt.ledgerEntryId ?? "未提供"}</code>
              </div>
              <div>
                {receipt.kind === "REPUTATION" ? "信誉" : "可用积分"} · 变动前{" "}
                {receipt.balanceBefore} → 变动后 {receipt.balanceAfter}
              </div>
            </div>
          }
        />
      )}
      <AccountLedgers />
      {draft !== null && (
        <AdjustmentDialog
          key={draft}
          userId={userId}
          onClose={() => setDraft(null)}
          onNew={() => setDraft(draft + 1)}
          onDenied={async (to) => {
            setDraft(null);
            await clearConsoleCache(client);
            await navigate({ to, replace: true });
          }}
          onReceipt={(value) => {
            setReceipt(value);
            setDraft(null);
            void client.invalidateQueries({ queryKey: accountKey(userId) });
            void client.invalidateQueries({
              queryKey: ["console", "admin", "incentives", "stats"],
            });
          }}
        />
      )}
    </section>
  );
}
