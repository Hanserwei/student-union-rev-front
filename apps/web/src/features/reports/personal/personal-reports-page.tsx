import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { memberKey, meQueryOptions } from "../../identity";
import { PersonalReportCard } from "./personal-report-card";

const route = getRouteApi("/me_/reports");

export function PersonalReportsPage(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const me = useQuery(meQueryOptions());
  const query = useQuery({
    queryKey: ["me", memberKey(me.data), "reports", page, size],
    enabled: Boolean(me.data),
    queryFn: async ({ signal }) => {
      const { data } = await createWebClient().fetch.GET("/api/v1/me/reports", {
        params: { query: { page, size } },
        signal,
        cache: "no-store",
      });
      if (!data) throw new Error("未收到报告列表。");
      return data;
    },
  });
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  if (me.data === null || isUnauthorizedError(query.error))
    return (
      <BrowseEmpty title="请先登录，再查看你的报告">
        <Link
          to="/login"
          search={{ redirect: `/me/reports?page=${page}&size=${size}` }}
          className="inline-flex min-h-11 items-center text-primary"
        >
          前往登录
        </Link>
      </BrowseEmpty>
    );
  if (query.isPending) return <ReaderSkeleton />;
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  return (
    <section className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">我的报告</h1>
        {query.data.totalElements != null && (
          <span className="text-sm text-muted-foreground tabular-nums">
            共 {query.data.totalElements} 篇
          </span>
        )}
      </header>
      {query.data.items?.length ? (
        query.data.items.map((report) => (
          <PersonalReportCard
            key={report.reportId ?? `${report.createdAt}-${report.listing?.listingId}`}
            report={report}
          />
        ))
      ) : (
        <BrowseEmpty title={page ? "本页暂无报告" : "还没有提交过体验报告"}>
          <Link className="inline-flex min-h-11 items-center text-sm text-primary" to="/">
            前往车库
          </Link>
        </BrowseEmpty>
      )}
      <Pagination
        page={page}
        size={size}
        total={query.data.totalElements ?? 0}
        onPage={(next) => void navigate({ search: { page: next, size } })}
      />
    </section>
  );
}
