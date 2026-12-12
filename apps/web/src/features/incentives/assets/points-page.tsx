import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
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
import { PointsBalance } from "./points-balance";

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
  const months = new Map<string, components["schemas"]["PointsLedgerEntry"][]>();
  for (const entry of ledger.data?.items ?? []) {
    const month = entry.occurredAt
      ? formatLocal(entry.occurredAt, undefined, "yyyy 年 M 月")
      : "其他记录";
    const entries = months.get(month);
    if (entries) entries.push(entry);
    else months.set(month, [entry]);
  }
  return (
    <section aria-label="个人积分" className="grid gap-4">
      <h1 className="sr-only">积分明细</h1>
      {summary.isError ? (
        <QueryError error={summary.error} retry={() => void summary.refetch()} />
      ) : summary.isPending ? (
        <Skeleton aria-label="正在加载积分余额" className="h-44 rounded-2xl" />
      ) : (
        <PointsBalance summary={summary.data} />
      )}
      <h2 className="mt-1 text-base font-semibold">积分流水</h2>
      {ledger.isError ? (
        <QueryError error={ledger.error} retry={() => void ledger.refetch()} />
      ) : ledger.isPending ? (
        <ReaderSkeleton />
      ) : (
        <>
          {months.size ? (
            <ul aria-label="积分流水" className="grid gap-5">
              {Array.from(months, ([month, entries]) => (
                <li key={month} className="grid gap-2">
                  <p className="px-1 text-xs font-medium text-muted-foreground tabular-nums">
                    {month}
                  </p>
                  <ul className="rounded-2xl bg-surface-subtle">
                    {entries.map((entry) => (
                      <LedgerEntry
                        key={
                          entry.id ?? `${entry.referenceId}/${entry.occurredAt}/${entry.entryType}`
                        }
                        entry={entry}
                      />
                    ))}
                  </ul>
                </li>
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
