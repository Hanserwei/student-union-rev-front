import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { App, Button, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { deleteContent } from "../api/publication";
import {
  type ContentRow,
  contentKey,
  contentListOptions,
  refreshAfterContentDeletion,
} from "../api/queries";
import { type ContentKind, contentLabels, newPath } from "../schemas/kinds";
import { type ContentSearch, contentSearch } from "../schemas/search";
import { type ActionSelection, ContentActionDialog } from "./content-action-dialog";
import { ContentBatchActions } from "./content-batch-actions";
import { ContentFilters } from "./content-filters";
import { buildContentColumns } from "./content-list-columns";
import { ContentReorderDialog } from "./content-reorder-dialog";
import { ContentStats } from "./content-stats";

interface Props {
  kind: ContentKind;
  search: ContentSearch;
  onSearch: (next: ContentSearch) => void;
}

export function ContentListPage({ kind, search, onSearch }: Props): ReactElement {
  const query = useQuery(contentListOptions(kind, search));
  const client = useQueryClient();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [actionTarget, setActionTarget] = useState<ActionSelection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentRow | null>(null);
  const [reordering, setReordering] = useState(false);
  const label = contentLabels[kind];
  const supportsReorder = kind !== "entertainments";
  const rows = query.data?.rows ?? [];

  const tableSelection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey: JSON.stringify([kind, search]),
  });

  const columns = buildContentColumns(kind, setActionTarget, setDeleteTarget);

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          {label}管理
        </Typography.Title>
        <Space size="small">
          {supportsReorder && (
            <Button
              autoInsertSpace={false}
              icon={<OrderedListOutlined aria-hidden="true" />}
              onClick={() => setReordering(true)}
            >
              {kind === "announcements" ? "调整置顶排序" : "调整排序"}
            </Button>
          )}
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => void navigate({ to: newPath(kind) })}
          >
            新建{label}
          </Button>
        </Space>
      </header>
      <ContentStats cityCode={search.cityCode} />
      <ContentFilters
        key={JSON.stringify(search)}
        kind={kind}
        search={search}
        onSearch={onSearch}
      />
      <ContentBatchActions
        key={tableSelection.resetKey}
        kind={kind}
        cityCode={search.cityCode}
        selection={tableSelection}
      />
      <DataTable<ContentRow>
        rows={rows}
        rowKey={(r) => r.id ?? r.title}
        selection={{
          selectedKeys: tableSelection.selectedKeys,
          onChange: tableSelection.setSelectedKeys,
          getCheckboxProps: (r) => ({ disabled: !r.id }),
        }}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        onReset={() => onSearch(contentSearch.parse({}))}
        emptyText={`没有符合条件的${label}`}
        pagination={{
          page: search.page,
          size: search.size,
          totalElements: query.data?.total,
          revalidating: query.fetchStatus !== "idle",
          onChange: (page, size) => onSearch({ ...search, page, size }),
        }}
        columns={columns}
      />
      {reordering && kind !== "entertainments" && (
        <ContentReorderDialog
          kind={kind}
          initialCityCode={search.scope === "GLOBAL" ? "" : search.cityCode}
          onClose={() => setReordering(false)}
          onSaved={async () => {
            await client.invalidateQueries({ queryKey: contentKey });
          }}
        />
      )}
      {actionTarget && (
        <ContentActionDialog
          {...actionTarget}
          kind={kind}
          onClose={() => setActionTarget(null)}
          onRefresh={async () => {
            await query.refetch();
            setActionTarget(null);
          }}
          onSaved={async () => {
            await client.invalidateQueries({ queryKey: contentKey });
            setActionTarget(null);
          }}
        />
      )}
      {deleteTarget && (
        <ReasonDialog
          title={`删除${label}`}
          description={`即将永久删除${label}「${deleteTarget.title}」，删除后不可恢复。`}
          onDismiss={() => setDeleteTarget(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: contentKey })}
          onConfirm={async (reason) => {
            if (!deleteTarget.id) throw new Error("缺少内容编号，请刷新。");
            await deleteContent(kind, deleteTarget.id, deleteTarget.version, reason);
            message.success(`已删除${label}`);
            await refreshAfterContentDeletion(client, kind, deleteTarget.id);
          }}
        />
      )}
    </div>
  );
}
