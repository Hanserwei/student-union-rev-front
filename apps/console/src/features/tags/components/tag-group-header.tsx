import { Switch, Typography } from "antd";
import { type ReactElement, useId } from "react";
import type { TagGroup } from "../api/tags";
import { HighlightText } from "./highlight-text";

interface TagGroupHeaderProps {
  group: TagGroup;
  keyword: string;
  toggleLoading: boolean;
  blocked: boolean;
  onToggleGroup: (group: TagGroup, enabled: boolean) => void;
}

export function TagGroupHeader({
  group,
  keyword,
  toggleLoading,
  blocked,
  onToggleGroup,
}: TagGroupHeaderProps): ReactElement {
  const switchId = useId();
  const groupTitle = group.name ?? group.code ?? "标签组";

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <Typography.Title level={4} className="m-0! truncate text-base! font-semibold!">
        <HighlightText text={groupTitle} keyword={keyword} />
      </Typography.Title>
      <label
        htmlFor={switchId}
        className="touch-target inline-flex shrink-0 items-center gap-1.5 font-normal"
      >
        <Switch
          id={switchId}
          size="small"
          checked={group.enabled}
          loading={toggleLoading}
          disabled={!group.id || blocked}
          aria-label={`切换标签组 ${groupTitle} 启用状态`}
          onChange={(enabled) => onToggleGroup(group, enabled)}
        />
        <Typography.Text type="secondary" className="text-xs">
          {group.enabled ? "启用中" : "已停用"}
        </Typography.Text>
      </label>
    </div>
  );
}
