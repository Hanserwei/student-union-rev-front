import { ArrowDownOutlined, ArrowUpOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Select, Tag } from "antd";
import type { ReactElement } from "react";
import { moveOrderItem } from "../../../lib/order-list";
import type { TagGroup } from "../api/tags";
import type { FilteredTagGroup } from "./tag-filter";

interface TagGroupMobileSelectProps {
  items: readonly FilteredTagGroup[];
  activeGroupId: string | undefined;
  onSelect: (groupId: string) => void;
  onCreateGroup: () => void;
  reorderDisabled: boolean;
  onReorder: (groups: TagGroup[]) => void;
}

/**
 * 窄屏（< 1024px）标签组选择器：折叠左侧目录为顶部下拉选择，并保留新建标签组入口。
 */
export function TagGroupMobileSelect({
  items,
  activeGroupId,
  onSelect,
  onCreateGroup,
  reorderDisabled,
  onReorder,
}: TagGroupMobileSelectProps): ReactElement {
  const groups = items.map(({ group }) => group);
  const index = groups.findIndex((group) => group.id === activeGroupId);

  function move(offset: number): void {
    if (!activeGroupId || reorderDisabled || index < 0) return;
    onSelect(activeGroupId);
    onReorder(moveOrderItem(groups, index, index + offset));
  }

  return (
    <Card size="small">
      <div className="flex flex-wrap items-center gap-2">
        <Select<string>
          aria-label="选择标签组"
          className="touch-target min-w-0 basis-full sm:flex-1"
          {...(activeGroupId !== undefined ? { value: activeGroupId } : {})}
          onChange={(nextId) => onSelect(nextId)}
          options={items.flatMap(({ group }) => {
            if (!group.id) return [];
            const title = group.name ?? group.code ?? "标签组";
            const count = group.tags?.length ?? 0;
            return [
              {
                value: group.id,
                label: (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-[var(--ant-color-text)]">
                        {title}
                      </span>
                      <span className="truncate font-mono text-xs text-[var(--ant-color-text-secondary)]">
                        {group.code}
                      </span>
                      {!group.enabled && (
                        <Tag variant="filled" color="default" className="m-0!">
                          已停用
                        </Tag>
                      )}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--ant-color-text-secondary)]">
                      {count} 项
                    </span>
                  </div>
                ),
              },
            ];
          })}
        />
        <Button
          aria-label="上移当前标签组"
          className="touch-target"
          title="上移当前标签组"
          icon={<ArrowUpOutlined />}
          disabled={reorderDisabled || index <= 0}
          onClick={() => move(-1)}
        />
        <Button
          aria-label="下移当前标签组"
          className="touch-target"
          title="下移当前标签组"
          icon={<ArrowDownOutlined />}
          disabled={reorderDisabled || index < 0 || index === groups.length - 1}
          onClick={() => move(1)}
        />
        <Button
          type="dashed"
          className="touch-target"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={onCreateGroup}
        >
          新建标签组
        </Button>
      </div>
    </Card>
  );
}
