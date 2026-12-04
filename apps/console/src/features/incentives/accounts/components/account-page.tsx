import { Button, Card, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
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
  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">会员双账本</h1>
          <Link
            className="break-all text-sm text-primary underline"
            to="/admin/users/$userId"
            params={{ userId }}
          >
            会员治理详情 · {userId}
          </Link>
        </div>
        <Button disabled={!account.isSuccess} onClick={() => setDraft(0)}>
          人工调账
        </Button>
      </header>
      {account.isError ? (
        <ProblemNotice error={account.error} onRetry={() => void account.refetch()} />
      ) : account.isPending ? (
        <Skeleton className="h-24" />
      ) : (
        <Card>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {Object.entries({
              可用积分: account.data.availablePoints,
              冻结积分: account.data.frozenPoints,
              信誉分: account.data.reputationScore,
              已通过报告: account.data.approvedReportCount,
              账户版本: account.data.version,
            }).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {receipt && (
        <div role="status" className="rounded-lg border border-success/40 bg-card p-3 text-sm">
          <h2 className="font-semibold text-success">调账已入账</h2>
          <p>
            分录 ID <code className="break-all">{receipt.ledgerEntryId ?? "未提供"}</code>
          </p>
          <p>
            {receipt.kind === "REPUTATION" ? "信誉" : "可用积分"} · 变动前 {receipt.balanceBefore} →
            变动后 {receipt.balanceAfter}
          </p>
        </div>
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
