import { SearchOutlined } from "@ant-design/icons";
import { Input, type InputRef, Typography } from "antd";
import type { ReactElement, RefObject } from "react";

interface TagsHeaderProps {
  keyword: string;
  searchInputRef: RefObject<InputRef | null>;
  onChangeKeyword: (value: string) => void;
}

/**
 * 标签字典顶部栏：左侧 24px 标题，右侧单个 320px 实时搜索框（支持 ⌘K / Ctrl+K 聚焦）。
 */
export function TagsHeader({
  keyword,
  searchInputRef,
  onChangeKeyword,
}: TagsHeaderProps): ReactElement {
  return (
    <header data-tour="tags-header" className="flex flex-wrap items-center justify-between gap-3">
      <Typography.Title level={2} className="m-0! text-[24px]! leading-snug! font-semibold!">
        标签字典
      </Typography.Title>
      <Input
        ref={searchInputRef}
        allowClear
        size="large"
        value={keyword}
        onChange={(event) => onChangeKeyword(event.target.value)}
        placeholder="搜索标签组、标签或编码"
        aria-label="搜索标签字典"
        prefix={
          <SearchOutlined
            aria-hidden="true"
            className="text-[16px] text-[var(--ant-color-text-tertiary)]"
          />
        }
        suffix={
          !keyword ? (
            <kbd className="hidden rounded border border-[var(--ant-color-border)] bg-[var(--ant-color-fill-quaternary)] px-1.5 py-0.5 font-mono text-[12px] leading-none text-[var(--ant-color-text-tertiary)] sm:inline-block">
              ⌘K
            </kbd>
          ) : undefined
        }
        className="w-full sm:w-80!"
      />
    </header>
  );
}
