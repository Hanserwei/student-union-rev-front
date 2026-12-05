import { PlusOutlined } from "@ant-design/icons";
import { formatLocal } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { RowActions } from "../../../lib/row-actions";
import { actionLabel, type ContentAction } from "../api/publication";
import { type ContentRow, contentKey, contentListOptions } from "../api/queries";
import { type ContentKind, contentLabels, editPath, newPath } from "../schemas/kinds";
import { type ContentSearch, contentSearch } from "../schemas/search";
import { type ActionSelection, ContentActionDialog } from "./content-action-dialog";
import { ContentFilters } from "./content-filters";
import { ContentStats } from "./content-stats";

interface Props {
  kind: ContentKind;
  search: ContentSearch;
  onSearch: (next: ContentSearch) => void;
}

function actions(kind: ContentKind, row: ContentRow): ContentAction[] {
  if (kind === "notices") return ["status"];
  const publish = row.published ? "unpublish" : "publish";
  return kind === "announcements" ? ["pin", publish] : [publish];
}

export function ContentListPage({ kind, search, onSearch }: Props): ReactElement {
  const query = useQuery(contentListOptions(kind, search));
  const client = useQueryClient();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<ActionSelection | null>(null);
  const label = contentLabels[kind];

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          {label}管理
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => void navigate({ to: newPath(kind) })}
        >
          新建{label}
        </Button>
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
          totalPages: catalogPageCount(query.data?.total ?? 0, search.size),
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
                  <Tag variant="filled" color="warning" className="m-0!">
                    置顶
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
              const items = available.map((action) => ({
                label: actionLabel(action, r),
                destructive: action === "unpublish" || (action === "status" && r.enabled),
                onClick: () => setSelection({ row: r, action }),
              }));
              return <RowActions label={r.title} disabled={!r.id} items={items} />;
            },
          },
        ]}
      />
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
    </div>
  );
}
