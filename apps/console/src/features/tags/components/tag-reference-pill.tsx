import { Link } from "@tanstack/react-router";
import { Popover } from "antd";
import type { ReactElement } from "react";
import type { Tag } from "../api/tags";
import { totalTagReferences } from "./tag-helpers";

interface TagReferencePillProps {
  tag: Tag;
  title: string;
}

/**
 * 单个引用胶囊：展示「档案 X · 专区 Y」，0 值弱化；总引用 > 0 时可点击展开明细与快捷跳转。
 */
export function TagReferencePill({ tag, title }: TagReferencePillProps): ReactElement {
  const totalRefs = totalTagReferences(tag);

  const capsuleBody = (
    <span className="inline-flex items-center gap-1 text-[13px] leading-5 tabular-nums">
      <span
        className={
          tag.listingCount > 0
            ? "font-medium text-[var(--ant-color-text)]"
            : "text-[var(--ant-color-text-quaternary)]"
        }
      >
        档案 {tag.listingCount}
      </span>
      <span className="text-[var(--ant-color-text-quaternary)]">·</span>
      <span
        className={
          tag.collectionCount > 0
            ? "font-medium text-[var(--ant-color-text)]"
            : "text-[var(--ant-color-text-quaternary)]"
        }
      >
        专区 {tag.collectionCount}
      </span>
    </span>
  );

  if (totalRefs === 0) {
    return (
      <span className="inline-flex h-8 items-center rounded-full border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] px-3">
        {capsuleBody}
      </span>
    );
  }

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      title="引用明细"
      content={
        <div className="grid w-64 gap-2 text-[14px] leading-relaxed">
          <div className="grid gap-1 tabular-nums text-[var(--ant-color-text)]">
            <div>车库档案：{tag.listingCount} 个</div>
            <div>主题专区：{tag.collectionCount} 个</div>
          </div>
          <p className="m-0 text-[13px] text-[var(--ant-color-text-secondary)]">
            档案与专区列表页当前不支持按标签直筛，跳转后可在对应页面浏览管理。
          </p>
          <div className="flex items-center gap-4 pt-1 text-[14px]">
            <Link to="/admin/listings" className="text-[var(--ant-color-primary)]">
              前往车库档案
            </Link>
            <Link to="/admin/collections" className="text-[var(--ant-color-primary)]">
              前往主题专区
            </Link>
          </div>
        </div>
      }
    >
      <button
        type="button"
        aria-label={`查看 ${title} 引用明细`}
        className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[var(--ant-color-border)] bg-[var(--ant-color-fill-quaternary)] px-3 transition-colors hover:border-[var(--ant-color-primary-border)] hover:bg-[var(--ant-color-primary-bg)]"
      >
        {capsuleBody}
      </button>
    </Popover>
  );
}
