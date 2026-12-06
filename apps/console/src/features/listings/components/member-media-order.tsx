import { LoadingOutlined, UndoOutlined } from "@ant-design/icons";
import type { components } from "@student-union/api-client";
import { Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { countMovedOrderItems, type ReorderableItem } from "../../../lib/order-list";
import { SortableOrderList } from "../../../lib/sortable-order-list";

type Shot = NonNullable<components["schemas"]["AdminListingDetail"]["memberMedia"]>[number];
interface Props {
  shots: (Shot & { id: string })[];
  locked: boolean;
  busy: boolean;
  onCancel: () => void;
  onSave: (orderedMediaIds: string[]) => void;
}

export function MemberMediaOrder({ shots, busy, locked, onCancel, onSave }: Props): ReactElement {
  const baseOrderItems: ReorderableItem[] = shots.map((shot, index) => ({
    key: shot.id,
    title: `${shot.mediaType === "VIDEO" ? "实拍视频" : "实拍图片"} #${index + 1}`,
    subtitle: shot.id,
    badge: (
      <Space size={4}>
        <Tag variant="filled" className="m-0!">
          {shot.mediaType === "VIDEO" ? "视频" : "图片"}
        </Tag>
        <Tag variant="filled" color={shot.hasThumbnail ? "processing" : "default"} className="m-0!">
          {shot.hasThumbnail ? "有缩略图" : "无缩略图"}
        </Tag>
      </Space>
    ),
    currentOrder: shot.sortOrder,
  }));
  const [orderedShots, setOrderedShots] = useState<ReorderableItem[] | null>(null);
  const initialKeys = baseOrderItems.map((item) => item.key);
  const draftShots = orderedShots ?? baseOrderItems;
  const movedCount = countMovedOrderItems(draftShots, initialKeys);
  const orderChanged = movedCount > 0;

  return (
    <div className="grid gap-3">
      <SortableOrderList
        items={draftShots}
        initialKeys={initialKeys}
        onChange={setOrderedShots}
        disabled={locked}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
        <Typography.Text type="secondary" className="text-xs tabular-nums">
          {orderChanged
            ? `共 ${draftShots.length} 项 · 已调整 ${movedCount} 项`
            : `共 ${draftShots.length} 项 · 顺序未变化`}
        </Typography.Text>
        <Space size="small">
          <Button
            size="small"
            autoInsertSpace={false}
            icon={<UndoOutlined aria-hidden="true" />}
            disabled={locked || !orderChanged}
            onClick={() => {
              setOrderedShots(null);
            }}
          >
            重置顺序
          </Button>
          <Button size="small" autoInsertSpace={false} disabled={busy} onClick={onCancel}>
            取消
          </Button>
          <Button
            size="small"
            type="primary"
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={locked || !orderChanged}
            onClick={() => onSave(draftShots.map((item) => item.key))}
          >
            {busy ? "保存中…" : "保存排序"}
          </Button>
        </Space>
      </div>
    </div>
  );
}
