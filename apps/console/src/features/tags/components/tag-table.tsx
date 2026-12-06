import { App, Switch, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { DataTable } from "../../../lib/data-table";
import { RowActions } from "../../../lib/row-actions";
import type { RowUpdates } from "../../../lib/use-row-updates";
import { type TagFlag, type Tag as TagItem, updateTagToggle } from "../api/tags";

interface TagTableProps {
  rows: TagItem[];
  groupId: string | undefined;
  updates: RowUpdates<TagFlag>;
  onRefresh: () => Promise<void>;
  onEditTag: (groupId: string, tag: TagItem) => void;
  onDeleteTag: (tag: TagItem) => void;
}

export function TagTable({
  rows,
  groupId,
  updates,
  onRefresh,
  onEditTag,
  onDeleteTag,
}: TagTableProps): ReactElement {
  const { message } = App.useApp();

  function flagSwitch(tag: TagItem, field: TagFlag): ReactElement {
    const update = updates.get(tag.id);
    const flagLabel = field === "enabled" ? "启用状态" : "快捷筛选";
    return (
      <Switch
        size="small"
        checked={tag[field]}
        loading={update?.pending === field}
        disabled={!tag.id || !groupId || update?.blocked === true}
        aria-label={`切换 ${tag.name ?? tag.code ?? "标签"} ${flagLabel}`}
        onChange={(checked) => {
          if (!groupId) return;
          void updates.submit(tag.id, field, async () => {
            await updateTagToggle(groupId, tag, field, checked);
            message.success(
              field === "enabled"
                ? checked
                  ? "已启用标签"
                  : "已停用标签"
                : checked
                  ? "已设为快捷筛选"
                  : "已取消快捷筛选",
            );
            await onRefresh();
          });
        }}
      />
    );
  }
  return (
    <DataTable
      rows={rows}
      rowKey={(r) => r.id ?? r.code ?? ""}
      onRetry={() => void onRefresh()}
      emptyText="该组尚无标签。"
      columns={[
        {
          header: "标签",
          cell: (item) => (
            <div>
              <div>{item.name}</div>
              <Typography.Text type="secondary" className="font-mono text-xs">
                {item.code}
              </Typography.Text>
            </div>
          ),
        },
        {
          header: "说明",
          cell: (item) =>
            item.description ? (
              item.description
            ) : (
              <Typography.Text type="secondary">—</Typography.Text>
            ),
        },
        {
          header: "快捷筛选",
          cell: (item) => flagSwitch(item, "quickFilter"),
        },
        { header: "状态", cell: (item) => flagSwitch(item, "enabled") },
        {
          header: "引用",
          cell: (item) => {
            const refs = item.listingCount + item.collectionCount;
            if (refs === 0) {
              return (
                <Tag variant="filled" color="default" className="m-0!">
                  未使用
                </Tag>
              );
            }
            return (
              <Typography.Text className="text-xs tabular-nums">
                档案 {item.listingCount} / 专区 {item.collectionCount}
              </Typography.Text>
            );
          },
        },
        {
          header: "排序",
          cell: (item) => <span className="tabular-nums">{item.sortOrder}</span>,
        },
        {
          header: "操作",
          cell: (item) => {
            const refs = item.listingCount + item.collectionCount;
            return (
              <RowActions
                label={item.name ?? item.code ?? "标签"}
                disabled={!groupId || !item.id || updates.get(item.id)?.blocked === true}
                items={[
                  {
                    label: "编辑",
                    onClick: () => {
                      if (groupId) onEditTag(groupId, item);
                    },
                  },
                  {
                    label: "删除",
                    destructive: true,
                    separatorBefore: true,
                    disabled: refs > 0,
                    ...(refs > 0
                      ? {
                          disabledReason: `仍有 ${refs} 个引用（档案 ${item.listingCount} / 专区 ${item.collectionCount}），无法删除`,
                        }
                      : {}),
                    onClick: () => onDeleteTag(item),
                  },
                ]}
              />
            );
          },
        },
      ]}
    />
  );
}
