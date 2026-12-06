import { useQuery } from "@tanstack/react-query";
import { Space, Tag } from "antd";
import { type ReactElement, useState } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { toOrderItems } from "../../../lib/order-list";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { reorderContent } from "../api/publication";
import {
  type ContentRow,
  contentReorderOptions,
  type ReorderableContentKind,
} from "../api/queries";

interface ContentReorderDialogProps {
  kind: ReorderableContentKind;
  initialCityCode: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const dialogCopy: Record<
  ReorderableContentKind,
  {
    title: string;
    description: string;
    emptyDescription: string;
    orderLabel?: string;
  }
> = {
  notices: {
    title: "调整通知条排序",
    description: "按作用域调整通知条展示顺序；仅调整排序权重，不会停用已生效通知。",
    emptyDescription: "当前作用域暂无通知条。",
  },
  faqs: {
    title: "调整问答排序",
    description: "按作用域调整问答展示顺序；仅调整排序权重，不会将已发布问答打回草稿。",
    emptyDescription: "当前作用域暂无问答。",
  },
  announcements: {
    title: "调整置顶排序",
    description: "仅展示所选作用域内已置顶的公告，拖拽或使用快捷按钮调整置顶展示顺序。",
    emptyDescription: "当前作用域暂无已置顶公告。",
    orderLabel: "置顶序",
  },
};

/**
 * 通知条 / 问答 / 置顶公告的统一独立排序弹窗，支持在“全站”与指定城市之间切换作用域。
 */
export function ContentReorderDialog({
  kind,
  initialCityCode,
  onClose,
  onSaved,
}: ContentReorderDialogProps): ReactElement {
  const [cityCode, setCityCode] = useState(initialCityCode);
  const query = useQuery(contentReorderOptions(kind, cityCode));
  const rows = (query.data ?? []).filter((r): r is ContentRow & { id: string } => Boolean(r.id));
  const copy = dialogCopy[kind];

  return (
    <ReorderDialog
      title={copy.title}
      description={copy.description}
      key={`${kind}:${cityCode}`}
      renderHeader={(locked) => (
        <CatalogCityField
          locked={locked}
          value={cityCode}
          emptyLabel="全站"
          onChange={setCityCode}
        />
      )}
      items={rows.map((r) => ({
        key: r.id,
        title: r.title,
        subtitle: r.category,
        badge: (
          <Space size={4}>
            <Tag
              variant="filled"
              color={r.published || r.enabled ? "success" : "default"}
              className="m-0!"
            >
              {r.status}
            </Tag>
            {kind === "announcements" && r.pinned && (
              <Tag variant="filled" color="warning" className="m-0! tabular-nums">
                置顶 #{r.pinOrder}
              </Tag>
            )}
          </Space>
        ),
        currentOrder: kind === "announcements" ? r.pinOrder : r.sortOrder,
        version: r.version,
      }))}
      loading={query.isPending}
      loadError={query.error}
      onReload={async () => {
        await query.refetch({ throwOnError: true });
      }}
      emptyDescription={copy.emptyDescription}
      orderLabel={copy.orderLabel}
      onSave={async (ordered) => {
        await reorderContent(kind, cityCode || null, toOrderItems(ordered));
        await onSaved();
      }}
      onClose={onClose}
    />
  );
}
