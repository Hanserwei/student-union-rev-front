import { getRouteApi } from "@tanstack/react-router";
import { Card, Tabs, Typography } from "antd";
import type { ReactElement } from "react";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { AccessTable } from "./access-table";
import { JobsTable } from "./jobs-table";
import { MediaFilters } from "./media-filters";
import { MediaStats } from "./media-stats";
import { PurgeAction } from "./purge-action";

const route = getRouteApi("/admin/ops/media");

export function MediaPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const tab = search.tab ?? "jobs";
  const filterKey = JSON.stringify(search);

  return (
    <div className="grid min-w-0 gap-4 tabular-nums">
      <header
        data-tour="ops-media-header"
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <Typography.Title level={3} className="m-0!">
          私有凭证运维
        </Typography.Title>
        <div data-tour="ops-media-purge">
          <PurgeAction />
        </div>
      </header>
      <MediaStats cityCode={search.cityCode} />
      <Tabs
        destroyOnHidden
        activeKey={tab}
        tabBarExtraContent={
          tab === "audit" ? (
            <CsvExportButton
              request={{
                path: "/api/v1/admin/media/audit-logs/export",
                query: {
                  assetId: search.assetId ?? null,
                  reportId: search.reportId ?? null,
                  actorUserId: search.actorUserId ?? null,
                  cityCode: search.cityCode ?? null,
                  action: search.action ?? null,
                  granted: search.granted ?? null,
                  from: search.from ?? null,
                  to: search.to ?? null,
                },
                fallbackFilename: defaultCsvFilename("media-audit-logs"),
              }}
            />
          ) : undefined
        }
        onChange={(next) =>
          void navigate({
            search: { ...search, tab: next === "audit" ? "audit" : "jobs", page: 0 },
          })
        }
        items={[
          {
            key: "jobs",
            label: "处理任务",
            children: (
              <div className="grid min-w-0 gap-4">
                <Card size="small">
                  <MediaFilters key={filterKey} />
                </Card>
                <JobsTable />
              </div>
            ),
          },
          {
            key: "audit",
            label: "凭证访问审计",
            children: (
              <div className="grid min-w-0 gap-4">
                <Card size="small">
                  <MediaFilters key={filterKey} />
                </Card>
                <AccessTable />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
