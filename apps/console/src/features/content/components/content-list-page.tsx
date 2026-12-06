import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { formatLocal } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { App, Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { actionLabel, type ContentAction, deleteContent } from "../api/publication";
import {
  type ContentRow,
  contentKey,
  contentListOptions,
  refreshAfterContentDeletion,
} from "../api/queries";
import { type ContentKind, contentLabels, editPath, newPath } from "../schemas/kinds";
import { type ContentSearch, contentSearch } from "../schemas/search";
import { type ActionSelection, ContentActionDialog } from "./content-action-dialog";
import { ContentFilters } from "./content-filters";
import { ContentReorderDialog } from "./content-reorder-dialog";
import { ContentStats } from "./content-stats";

interface Props {
  kind: ContentKind;
  search: ContentSearch;
  onSearch: (next: ContentSearch) => void;
}

function actions(kind: ContentKind, row: ContentRow): ContentAction[] {
  if (kind === "notices") return ["status"];
  const publish = row.published ? "unpublish" : "publish";
  if (kind === "announcements") return ["pin", publish];
  if (kind === "entertainments") return ["feature", publish];
  return [publish];
}

export function ContentListPage({ kind, search, onSearch }: Props): ReactElement {
  const query = useQuery(contentListOptions(kind, search));
  const client = useQueryClient();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<ActionSelection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentRow | null>(null);
  const [reordering, setReordering] = useState(false);
  const label = contentLabels[kind];
  const supportsReorder = kind !== "entertainments";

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
      <DataTable<ContentRow>
        rows={query.data?.rows ?? []}
        rowKey={(r) => r.id ?? r.title}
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
        columns={[
          {
            header: kind === "faqs" ? "问题" : "标题",
            cell: (r) =>
              r.id ? (
                <Link
                  className="font-medium text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to={editPath(kind)}
                  params={{ id: r.id }}
                >
                  <span className="line-clamp-2">{r.title}</span>
                </Link>
              ) : (
                r.title
              ),
          },
          { header: "城市", cell: (r) => r.city || "全站" },
          ...(kind === "notices"
            ? []
            : [{ header: "分类", cell: (r: ContentRow) => r.category || "—" }]),
          {
            header: "状态",
            cell: (r) => (
              <Space size={[4, 4]} wrap>
                <Tag
                  variant="filled"
                  color={r.published || r.enabled ? "success" : "default"}
                  className="m-0!"
                >
                  {r.status}
                </Tag>
                {r.pinned && (
                  <Tag variant="filled" color="warning" className="m-0! tabular-nums">
                    置顶 #{r.pinOrder}
                  </Tag>
                )}
                {r.featured && (
                  <Tag variant="filled" color="processing" className="m-0!">
                    精选
                  </Tag>
                )}
              </Space>
            ),
          },
          ...(kind === "notices" || kind === "faqs"
            ? [
                {
                  header: "排序",
                  cell: (r: ContentRow) => <span className="tabular-nums">{r.sortOrder}</span>,
                },
              ]
            : []),
          ...(kind === "notices"
            ? [
                {
                  header: "生效时间（本地）",
                  cell: (r: ContentRow) => (
                    <span className="tabular-nums">
                      {r.startsAt ? formatLocal(r.startsAt) : "—"} 至{" "}
                      {r.endsAt ? formatLocal(r.endsAt) : "长期有效"}
                    </span>
                  ),
                },
              ]
            : kind === "faqs"
              ? []
              : [
                  {
                    header: "发布时间（本地）",
                    cell: (r: ContentRow) => (
                      <span className="tabular-nums">
                        {r.publishedAt ? formatLocal(r.publishedAt) : "—"}
                      </span>
                    ),
                  },
                ]),
          {
            header: "操作",
            cell: (r) => {
              const available = actions(kind, r);
              const deleteBlocked = kind === "notices" ? r.enabled : r.published;
              const deleteDisabledReason = deleteBlocked
                ? kind === "notices"
                  ? "请先停用后再删除"
                  : "请先下架后再删除"
                : undefined;
              const items = [
                ...available.map((action) => ({
                  label: actionLabel(action, r),
                  destructive: action === "unpublish" || (action === "status" && r.enabled),
                  onClick: () => setSelection({ row: r, action }),
                })),
                {
                  label: "删除",
                  destructive: true,
                  separatorBefore: true,
                  disabled: deleteBlocked,
                  ...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {}),
                  onClick: () => setDeleteTarget(r),
                },
              ];
              return <RowActions label={r.title} disabled={!r.id} items={items} />;
            },
          },
        ]}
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
      {selection && (
        <ContentActionDialog
          {...selection}
          kind={kind}
          onClose={() => setSelection(null)}
          onRefresh={async () => {
            await query.refetch();
            setSelection(null);
          }}
          onSaved={async () => {
            await client.invalidateQueries({ queryKey: contentKey });
            setSelection(null);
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
