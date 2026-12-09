import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { formatUtc } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { App, Button, Card, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import {
  type Activity,
  activitiesOptions,
  configKey,
  deleteActivity,
  publishActivity,
} from "../api/config";
import { MAX_ACTIVITY_BATCH } from "../schemas/batch";
import {
  type ActivitySearch,
  activityLabels,
  activitySearch,
  activityStatus,
} from "../schemas/search";
import { ActivityBatchActions } from "./activity-batch-actions";
import { ActivityReorderDialog } from "./activity-reorder-dialog";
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
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<Publication>();
  const [reordering, setReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Activity>();
  const rows = list.data?.items ?? [];
  const tableSelection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey: JSON.stringify(search),
  });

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
        <Space size="small">
          <Button
            autoInsertSpace={false}
            icon={<OrderedListOutlined aria-hidden="true" />}
            onClick={() => setReordering(true)}
          >
            调整排序
          </Button>
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => void navigate({ to: "/admin/incentives/activities/new" })}
          >
            新建活动
          </Button>
        </Space>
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
      <ActivityBatchActions key={tableSelection.resetKey} selection={tableSelection} />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id ?? r.title ?? r.sortOrder}
        selection={{
          selectedKeys: tableSelection.selectedKeys,
          onChange: tableSelection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !row.id }),
          maxSelection: MAX_ACTIVITY_BATCH,
        }}
        error={list.error}
        loading={list.isPending}
        onRetry={() => void list.refetch()}
        onReset={() => onSearch(activitySearch.parse({}))}
        emptyText="没有符合条件的活动"
        pagination={{
          page: search.page,
          size: search.size,
          totalElements: list.data?.totalElements,
          revalidating: list.fetchStatus !== "idle",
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
          {
            header: "操作",
            cell: (r) => {
              const published = r.publishStatus === "PUBLISHED";
              const items = [
                ...(published ? [] : [{ label: "发布", onClick: () => select(r, "publish") }]),
                ...(r.publishStatus === "ARCHIVED"
                  ? []
                  : [{ label: "归档", destructive: true, onClick: () => select(r, "archive") }]),
                {
                  label: "删除",
                  destructive: true,
                  separatorBefore: true,
                  disabled: published,
                  ...(published ? { disabledReason: "请先归档后再删除" } : {}),
                  onClick: () => setDeleteTarget(r),
                },
              ];
              return <RowActions label={r.title ?? "活动"} disabled={!r.id} items={items} />;
            },
          },
        ]}
      />
      {reordering && (
        <ActivityReorderDialog
          onClose={() => setReordering(false)}
          onSaved={async () => {
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      {selection && (
        <ConfirmAction
          title={`${actionLabel}活动`}
          confirm={`确认${actionLabel}`}
          description={`《${selection.title}》。${selection.action === "publish" ? "发布后，会员可在活动窗口内查看。" : "归档后，会员端将停止展示。"}`}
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
      {deleteTarget && (
        <ReasonDialog
          title="删除活动"
          description={`即将永久删除限时活动「${deleteTarget.title ?? deleteTarget.id}」，删除后不可恢复。`}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
          onConfirm={async (reason) => {
            if (!deleteTarget.id) throw new Error("缺少活动标识。");
            await deleteActivity(deleteTarget.id, deleteTarget.version, reason);
            message.success("已删除活动");
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
    </section>
  );
}
