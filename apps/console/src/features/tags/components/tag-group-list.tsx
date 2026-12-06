import { Card, Tag } from "antd";
import { type ReactElement, useId } from "react";
import type { FilteredTagGroup } from "./tag-filter";

interface TagGroupListProps {
  items: readonly FilteredTagGroup[];
  totalCount: number;
  activeGroupId: string | undefined;
  searching: boolean;
  onSelect: (groupId: string) => void;
}

export function TagGroupList({
  items,
  totalCount,
  activeGroupId,
  searching,
  onSelect,
}: TagGroupListProps): ReactElement {
  const listId = useId();
  return (
    <Card
      size="small"
      title={
        <span className="tabular-nums">
          标签组（{searching ? `${items.length} / ${totalCount}` : totalCount}）
        </span>
      }
    >
      <nav aria-label="标签组目录" className="grid gap-1">
        {items.map(({ group, groupMatched, matchedTags }, index) => {
          const selected = Boolean(group.id && group.id === activeGroupId);
          const count = group.tags?.length ?? 0;
          const title = group.name ?? group.code ?? "标签组";
          const descriptionId = `${listId}-${index}`;
          return (
            <button
              key={group.id ?? group.code}
              type="button"
              disabled={!group.id}
              aria-label={title}
              aria-describedby={`${descriptionId}-code ${descriptionId}-state`}
              aria-current={selected ? "true" : undefined}
              onClick={() => {
                if (group.id) onSelect(group.id);
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-0 border-l-2 px-3 py-2 text-left transition-colors ${
                selected
                  ? "border-l-[var(--ant-color-primary)] bg-[var(--ant-color-primary-bg)]"
                  : "border-l-transparent bg-transparent hover:bg-[var(--ant-color-fill-tertiary)]"
              }`}
            >
              <span className="grid min-w-0">
                <span className="truncate font-medium text-[var(--ant-color-text)]">{title}</span>
                <span
                  id={`${descriptionId}-code`}
                  className="truncate font-mono text-xs text-[var(--ant-color-text-secondary)]"
                >
                  {group.code}
                </span>
              </span>
              <span id={`${descriptionId}-state`} className="flex shrink-0 items-center gap-1.5">
                {searching && (
                  <Tag variant="filled" color="processing" className="m-0!">
                    {groupMatched ? "分组匹配" : `匹配 ${matchedTags.length} 项`}
                  </Tag>
                )}
                {!group.enabled && (
                  <Tag variant="filled" color="default" className="m-0!">
                    停用
                  </Tag>
                )}
                <span className="text-xs tabular-nums text-[var(--ant-color-text-secondary)]">
                  {count} 项
                </span>
              </span>
            </button>
          );
        })}
      </nav>
    </Card>
  );
}
