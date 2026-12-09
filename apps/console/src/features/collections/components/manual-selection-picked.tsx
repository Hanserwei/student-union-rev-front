import type { components } from "@student-union/api-client";
import { Button, Checkbox, Empty, Modal, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";

type Selection = components["schemas"]["CollectionSelection"];

/** 手工选档右侧「选入顺序」面板入参。 */
export interface ManualSelectionPickedProps {
  value: Selection[];
  resolveLabel: (listingId: string) => string;
  onChange: (next: Selection[]) => void;
}

function reindex(items: readonly Selection[]): Selection[] {
  return items.map((item, sortOrder) => ({ ...item, sortOrder }));
}

/**
 * 专区手工选档右侧已选列表。
 * 支持单条上下移动与移除、多选批量移除以及带二次确认的清空已选，并始终维持 `sortOrder` 连续重排。
 */
export function ManualSelectionPicked({
  value,
  resolveLabel,
  onChange,
}: ManualSelectionPickedProps): ReactElement {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const presentIds = new Set(value.map((item) => item.listingId));
  const validCheckedIds = checkedIds.filter((id) => presentIds.has(id));
  const checkedSet = new Set(validCheckedIds);

  function toggleOne(id: string, checked: boolean): void {
    setCheckedIds((prev) => {
      const cleaned = prev.filter((item) => presentIds.has(item));
      if (!checked) return cleaned.filter((item) => item !== id);
      return cleaned.includes(id) ? cleaned : [...cleaned, id];
    });
  }

  function reorder(from: number, to: number): void {
    const moved = [...value];
    const [item] = moved.splice(from, 1);
    if (!item || to < 0 || to >= value.length) return;
    moved.splice(to, 0, item);
    onChange(reindex(moved));
  }

  function removeOne(listingId: string): void {
    setCheckedIds((prev) => prev.filter((id) => id !== listingId));
    onChange(reindex(value.filter((item) => item.listingId !== listingId)));
  }

  function removeBatch(): void {
    if (validCheckedIds.length === 0) return;
    const removed = new Set(validCheckedIds);
    setCheckedIds([]);
    onChange(reindex(value.filter((item) => !removed.has(item.listingId))));
  }

  return (
    <section className="grid content-start gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space size="small">
          <Typography.Text strong>选入顺序</Typography.Text>
          <Tag variant="filled" color={value.length > 0 ? "processing" : "default"}>
            {value.length}
          </Tag>
        </Space>
        {value.length > 0 && (
          <Space size="small" wrap>
            <Button
              htmlType="button"
              size="small"
              danger
              autoInsertSpace={false}
              disabled={validCheckedIds.length === 0}
              onClick={removeBatch}
            >
              批量移除（{validCheckedIds.length}）
            </Button>
            <Button
              htmlType="button"
              size="small"
              danger
              autoInsertSpace={false}
              onClick={() => setConfirmClear(true)}
            >
              清空已选
            </Button>
          </Space>
        )}
      </div>
      {!value.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚未选入档案。" />
      ) : (
        <ol className="m-0 grid list-none gap-1.5 p-0">
          {value.map((selection, index) => {
            const label = resolveLabel(selection.listingId);
            return (
              <li
                key={selection.listingId}
                className="flex flex-wrap items-center gap-1.5 rounded-md bg-[var(--ant-color-fill-tertiary)] px-2 py-1 text-xs"
              >
                <Checkbox
                  aria-label={`勾选已选 ${label}`}
                  checked={checkedSet.has(selection.listingId)}
                  onChange={(event) => toggleOne(selection.listingId, event.target.checked)}
                />
                <span className="min-w-0 flex-1 truncate tabular-nums">
                  {index + 1}. {label}
                </span>
                <Button
                  type="text"
                  size="small"
                  htmlType="button"
                  autoInsertSpace={false}
                  disabled={index === 0}
                  onClick={() => reorder(index, index - 1)}
                >
                  上移
                </Button>
                <Button
                  type="text"
                  size="small"
                  htmlType="button"
                  autoInsertSpace={false}
                  disabled={index === value.length - 1}
                  onClick={() => reorder(index, index + 1)}
                >
                  下移
                </Button>
                <Button
                  type="text"
                  size="small"
                  danger
                  htmlType="button"
                  autoInsertSpace={false}
                  onClick={() => removeOne(selection.listingId)}
                >
                  移除
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      {confirmClear && (
        <Modal
          open
          title="清空已选档案"
          destroyOnHidden
          mask={{ closable: false }}
          onCancel={() => setConfirmClear(false)}
          footer={
            <div className="flex justify-end gap-2">
              <Button
                htmlType="button"
                autoInsertSpace={false}
                onClick={() => setConfirmClear(false)}
              >
                取消
              </Button>
              <Button
                htmlType="button"
                type="primary"
                danger
                autoInsertSpace={false}
                onClick={() => {
                  setCheckedIds([]);
                  setConfirmClear(false);
                  onChange([]);
                }}
              >
                确认清空
              </Button>
            </div>
          }
        >
          <Typography.Paragraph type="secondary" className="mb-0!">
            确定清空当前已选的 {value.length} 条档案吗？清空后需保存专区才会生效。
          </Typography.Paragraph>
        </Modal>
      )}
    </section>
  );
}
