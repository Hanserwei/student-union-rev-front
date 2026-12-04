import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useMemberKey } from "../../../lib/member-api";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ledgerOptions, summaryOptions } from "../api/assets";
import { LedgerEntry } from "./ledger-entry";

const route = getRouteApi("/me_/points");

export function PointsPage(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const owner = useMemberKey();
  const summary = useQuery(summaryOptions(owner));
  const ledger = useQuery(ledgerOptions(owner, page, size));
  const onPage = (page: number): void => {
    void navigate({ search: { page, size } });
  };
  return (
    <section aria-label="个人积分" className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">积分明细</h1>
      {summary.isError ? (
        <QueryError error={summary.error} retry={() => void summary.refetch()} />
      ) : summary.isPending ? (
        <Skeleton aria-label="正在加载积分余额" className="h-20 rounded-xl" />
      ) : (
        <dl
          aria-label="当前余额"
          className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-4"
        >
          {(
            [
              ["可用积分", summary.data.availablePoints],
              ["冻结积分", summary.data.frozenPoints],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-all text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {ledger.isError ? (
        <QueryError error={ledger.error} retry={() => void ledger.refetch()} />
      ) : ledger.isPending ? (
        <ReaderSkeleton />
      ) : (
        <>
          {ledger.data.items?.length ? (
            <ul aria-label="积分流水" className="grid gap-3">
              {ledger.data.items.map((entry) => (
                <LedgerEntry
                  key={entry.id ?? `${entry.referenceId}/${entry.occurredAt}/${entry.entryType}`}
                  entry={entry}
                />
              ))}
            </ul>
          ) : (
            <BrowseEmpty title={page ? "本页暂无积分流水" : "还没有积分流水"}>
              {page ? (
                <Button variant="outline" onClick={() => onPage(0)}>
                  回到第一页
                </Button>
              ) : (
                <Link
                  to="/me/tasks"
                  className="inline-flex min-h-11 items-center px-3 text-sm text-primary"
                >
                  查看会员任务
                </Link>
              )}
            </BrowseEmpty>
          )}
          <Pagination
            page={page}
            size={size}
            total={ledger.data.totalElements ?? 0}
            onPage={onPage}
          />
        </>
      )}
    </section>
  );
}
