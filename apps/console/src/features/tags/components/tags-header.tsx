import { SearchOutlined } from "@ant-design/icons";
import { Input, type InputRef, Typography } from "antd";
import type { ReactElement, RefObject } from "react";

interface TagsHeaderProps {
  keyword: string;
  searchInputRef: RefObject<InputRef | null>;
  onChangeKeyword: (value: string) => void;
}

export function TagsHeader({
  keyword,
  searchInputRef,
  onChangeKeyword,
}: TagsHeaderProps): ReactElement {
  return (
    <header data-tour="tags-header" className="flex flex-wrap items-center justify-between gap-2">
      <Typography.Title level={3} className="m-0!">
        标签字典
      </Typography.Title>
      <Input
        ref={searchInputRef}
        allowClear
        value={keyword}
        onChange={(event) => onChangeKeyword(event.target.value)}
        placeholder="搜索标签组、标签或编码"
        aria-label="搜索标签字典"
        prefix={
          <SearchOutlined aria-hidden="true" className="text-[var(--ant-color-text-tertiary)]" />
        }
        className="touch-target w-full sm:w-72!"
      />
    </header>
  );
}
