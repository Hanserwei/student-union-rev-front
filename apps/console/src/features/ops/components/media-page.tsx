import { Button, Card } from "@student-union/ui";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { AccessTable } from "./access-table";
import { JobsTable } from "./jobs-table";
import { MediaFilters } from "./media-filters";
import { MediaStats } from "./media-stats";
import { PurgeAction } from "./purge-action";

const route = getRouteApi("/admin/ops/media");
export function MediaPage(): ReactElement {
  const search = route.useSearch();
  const tab = search.tab ?? "jobs";
  return (
    <div className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">私有凭证运维</h1>
        <PurgeAction />
      </header>
      <MediaStats cityCode={search.cityCode} />
      <nav className="flex flex-wrap gap-2" aria-label="凭证运维视图">
        {(
          [
            ["jobs", "处理任务"],
            ["audit", "凭证访问审计"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            nativeButton={false}
            variant={value === tab ? "default" : "outline"}
            render={
              <Link
                to="/admin/ops/media"
                search={{ ...search, tab: value, page: 0 }}
                aria-current={tab === value ? "page" : undefined}
              />
            }
          >
            {label}
          </Button>
        ))}
      </nav>
      <Card>
        <MediaFilters key={JSON.stringify(search)} />
      </Card>
      {tab === "audit" ? <AccessTable /> : <JobsTable />}
    </div>
  );
}
