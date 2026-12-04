import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { DICTIONARY_STALE_TIME, publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { memberKey, meQueryOptions } from "../../identity";
import { readFields } from "./report-fields";
import { ReportForm } from "./report-form";

const route = getRouteApi("/listings/$displayCode_/report/new");

export function NewReportPage(): ReactElement {
  const { displayCode } = route.useParams();
  const city = useCityCode();
  const me = useQuery(meQueryOptions());
  const listing = useQuery(
    publicQuery(city, ["listing", displayCode], (client, signal) =>
      client.GET("/api/v1/public/listings/{displayCode}", {
        params: { path: { displayCode } },
        signal,
      }),
    ),
  );
  const options = useQuery(
    publicQuery(
      city,
      ["report-form-options"],
      (client, signal) => client.GET("/api/v1/public/reports/form-options", { signal }),
      DICTIONARY_STALE_TIME,
    ),
  );
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  if (listing.isError)
    return <QueryError error={listing.error} retry={() => void listing.refetch()} />;
  if (options.isError)
    return <QueryError error={options.error} retry={() => void options.refetch()} />;
  if (me.isPending || listing.isPending || options.isPending) return <ReaderSkeleton />;
  const fields = readFields(options.data);
  if (!fields)
    return (
      <BrowseEmpty title="当前报告表单配置不完整，暂时无法投稿">
        <Button variant="outline" onClick={() => void options.refetch()}>
          重新获取表单
        </Button>
      </BrowseEmpty>
    );
  return (
    <section className="grid gap-4 wrap-anywhere">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">写体验报告</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {listing.data.stageName} <span className="font-mono tabular-nums">{displayCode}</span>
        </p>
      </header>
      <ReportForm
        key={JSON.stringify([city, displayCode, memberKey(me.data)])}
        city={city}
        fields={fields}
        member={me.data}
        displayCode={displayCode}
        maxEvidenceCount={options.data.maxEvidenceCount}
      />
    </section>
  );
}
