import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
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
  const query = useQuery(contentListOptions(kind, search)),
    client = useQueryClient();
  const [selection, setSelection] = useState<ActionSelection | null>(null);
  const label = contentLabels[kind];
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">{label}管理</h1>
        <Link
          to={newPath(kind)}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground md:min-h-8"
        >
          新建{label}
        </Link>
      </div>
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
                  className="inline-flex min-h-11 items-center font-medium text-primary underline md:min-h-0"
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
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Badge variant={r.published || r.enabled ? "success" : "secondary"}>
                  {r.status}
                </Badge>
                {r.pinned && <Badge variant="warning">置顶</Badge>}
                {r.featured && <Badge variant="info">精选</Badge>}
              </span>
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
