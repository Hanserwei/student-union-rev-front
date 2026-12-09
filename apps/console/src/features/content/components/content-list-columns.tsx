import { formatLocal } from "@student-union/domain";
import { Link } from "@tanstack/react-router";
import { Space, Tag } from "antd";
import type { TableColumn } from "../../../lib/data-table";
import { RowActions } from "../../../lib/row-actions";
import { actionLabel, type ContentAction } from "../api/publication";
import type { ContentRow } from "../api/queries";
import { type ContentKind, editPath } from "../schemas/kinds";
import type { ActionSelection } from "./content-action-dialog";

function rowActionKinds(kind: ContentKind, row: ContentRow): ContentAction[] {
  if (kind === "notices") return ["status"];
  const publish = row.published ? "unpublish" : "publish";
  if (kind === "announcements") return ["pin", publish];
  if (kind === "entertainments") return ["feature", publish];
  return [publish];
}

/** 根据内容类型构造内容列表的表格列定义。 */
export function buildContentColumns(
  kind: ContentKind,
  onSelectAction: (selection: ActionSelection) => void,
  onDelete: (row: ContentRow) => void,
): TableColumn<ContentRow>[] {
  return [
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
    ...(kind === "notices" ? [] : [{ header: "分类", cell: (r: ContentRow) => r.category || "—" }]),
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
        const available = rowActionKinds(kind, r);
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
            onClick: () => onSelectAction({ row: r, action }),
          })),
          {
            label: "删除",
            destructive: true,
            separatorBefore: true,
            disabled: deleteBlocked,
            ...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {}),
            onClick: () => onDelete(r),
          },
        ];
        return <RowActions label={r.title} disabled={!r.id} items={items} />;
      },
    },
  ];
}
