import { PlusOutlined } from "@ant-design/icons";
import { formatUtc } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button, Card, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { RowActions } from "../../../lib/row-actions";
import { type Activity, activitiesOptions, configKey, publishActivity } from "../api/config";
import {
  type ActivitySearch,
  activityLabels,
  activitySearch,
  activityStatus,
} from "../schemas/search";
import { ConfirmAction } from "./confirm-action";

interface Props {
  search: ActivitySearch;
  onSearch: (next: ActivitySearch) => void;
}
interface Publication {
  id: string;
  title: string;
  version: number;
  action: "publish" | "archive";
}

export function ActivitiesPage({ search, onSearch }: Props): ReactElement {
  const list = useQuery(activitiesOptions(search));
  const client = useQueryClient();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<Publication>();

  function select(row: Activity, action: Publication["action"]): void {
    if (row.id)
      setSelection({ id: row.id, version: row.version, title: row.title ?? "活动", action });
  }
  const actionLabel = selection?.action === "publish" ? "发布" : "归档";

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          限时活动
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => void navigate({ to: "/admin/incentives/activities/new" })}
        >
          新建活动
        </Button>
      </header>
      <Card size="small">
        <div className="max-w-52">
          <CatalogSelect
            label="发布状态"
            value={search.publishStatus}
            options={selectOptions(activityLabels, "全部状态")}
            onChange={(v) =>
              onSearch({
                ...search,
                publishStatus: activityStatus.safeParse(v).data ?? "",
                page: 0,
              })
            }
          />
        </div>
      </Card>
      <DataTable
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id ?? r.title ?? r.sortOrder}
        error={list.error}
        loading={list.isPending}
        onRetry={() => void list.refetch()}
        onReset={() => onSearch(activitySearch.parse({}))}
        emptyText="没有符合条件的活动"
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: catalogPageCount(list.data?.totalElements ?? 0, search.size),
          onChange: (page, size) => onSearch({ ...search, page, size }),
        }}
        columns={[
          {
            header: "活动标题",
            cell: (r) =>
              r.id ? (
                <Link
                  className="font-medium text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/incentives/activities/$id"
                  params={{ id: r.id }}
                >
                  <span className="line-clamp-2">{r.title || "编辑活动"}</span>
                </Link>
              ) : (
                r.title
              ),
          },
          {
            header: "发布状态",
            cell: (r) =>
              r.publishStatus && (
                <Tag
                  variant="filled"
                  color={r.publishStatus === "PUBLISHED" ? "success" : "default"}
                  className="m-0!"
                >
                  {activityLabels[r.publishStatus]}
                </Tag>
              ),
          },
          { header: "开始时间（UTC）", cell: (r) => r.startsAt && formatUtc(r.startsAt) },
          { header: "截止时间（UTC）", cell: (r) => r.endsAt && formatUtc(r.endsAt) },
          { header: "排序", cell: (r) => r.sortOrder },
          { header: "版本", cell: (r) => r.version },
          {
            header: "操作",
            cell: (r) => {
              const items = [
                ...(r.publishStatus === "PUBLISHED"
                  ? []
                  : [{ label: "发布", onClick: () => select(r, "publish") }]),
                ...(r.publishStatus === "ARCHIVED"
                  ? []
                  : [{ label: "归档", destructive: true, onClick: () => select(r, "archive") }]),
              ];
              return <RowActions label={r.title ?? "活动"} disabled={!r.id} items={items} />;
            },
          },
        ]}
      />
      {selection && (
        <ConfirmAction
          title={`${actionLabel}活动`}
          confirm={`确认${actionLabel}`}
          description={`《${selection.title}》 · 版本 ${selection.version}。 ${selection.action === "publish" ? "发布后，会员可在活动窗口内查看。" : "归档后，会员端将停止展示。"}`}
          onConfirm={async () => {
            await publishActivity(selection.id, selection.version, selection.action);
            await client.invalidateQueries({ queryKey: configKey });
          }}
          onClose={() => setSelection(undefined)}
          onRefresh={async () => {
            await list.refetch();
            setSelection(undefined);
          }}
        />
      )}
    </section>
  );
}
