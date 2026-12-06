import { LoadingOutlined, UndoOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { Alert, App, Button, Modal, Space, Spin, Typography } from "antd";
import { type ReactElement, type ReactNode, useState } from "react";
import {
  buildOrderedResults,
  countMovedOrderItems,
  type OrderedResultItem,
  type ReorderableItem,
} from "./order-list";
import { ProblemNotice } from "./problem-notice";
import { SortableOrderList } from "./sortable-order-list";

export interface ReorderDialogProps<T extends ReorderableItem> {
  title: string;
  description?: ReactNode | undefined;
  /** 弹窗顶部扩展区（例如同城专区或内容作用域选择器）。 */
  renderHeader?: (locked: boolean) => ReactNode;
  items: readonly T[];
  loading?: boolean | undefined;
  loadError?: unknown;
  onReload?: (() => Promise<void> | void) | undefined;
  emptyDescription?: string | undefined;
  insufficientHint?: string | undefined;
  orderLabel?: string | undefined;
  onSave: (ordered: OrderedResultItem<T>[]) => Promise<void>;
  onClose: () => void;
  successMessage?: string | undefined;
}

interface DraftSnapshot<T extends ReorderableItem> {
  initialKeys: readonly string[];
  items: T[];
}

/**
 * 管理后台统一的独立排序弹窗：
 * - 未开始拖拽前直接跟随最新列表快照；首次调整后锁定基准版本与顺序，防止后台自动刷新覆盖正在进行的拖拽；
 * - 遇到 409 CONFLICT 时锁定保存按钮并引导“刷新最新顺序”后重新排。
 */
export function ReorderDialog<T extends ReorderableItem>({
  title,
  description,
  renderHeader,
  items,
  loading = false,
  loadError,
  onReload,
  emptyDescription = "当前范围暂无可排序条目",
  insufficientHint = "当前范围少于 2 条记录，无需调整顺序。",
  orderLabel,
  onSave,
  onClose,
  successMessage = "已更新排序",
}: ReorderDialogProps<T>): ReactElement {
  const { message } = App.useApp();
  const [draft, setDraft] = useState<DraftSnapshot<T> | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>();
  const [refreshError, setRefreshError] = useState<unknown>();

  const currentItems = draft?.items ?? items;
  const initialKeys = draft?.initialKeys ?? items.map((item) => item.key);
  const changedCount = countMovedOrderItems(currentItems, initialKeys);
  const changed = changedCount > 0;
  const conflict = isConflictError(error);
  const effectiveLoading = loading || refreshing;
  const readError = loadError ?? refreshError;
  const locked =
    busy || effectiveLoading || conflict || Boolean(readError) || currentItems.length < 2;

  function handleChange(next: T[]): void {
    setError(undefined);
    setDraft({ initialKeys, items: next });
  }

  function handleReset(): void {
    setDraft(null);
    setError(undefined);
  }

  async function handleRefresh(): Promise<void> {
    if (busy || refreshing || !onReload) return;
    setRefreshing(true);
    try {
      await onReload();
      setDraft(null);
      setError(undefined);
      setRefreshError(undefined);
    } catch (failure) {
      // 刷新失败时保留冲突锁，避免重新提交已过期的版本。
      setRefreshError(failure);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSubmit(): Promise<void> {
    if (locked || !changed) return;
    setBusy(true);
    setError(undefined);
    try {
      const results = buildOrderedResults(currentItems, initialKeys);
      await onSave(results);
      message.success(successMessage);
      onClose();
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={title}
      width={680}
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <div className="mt-3 grid gap-3">
        {description && (
          <Typography.Paragraph type="secondary" className="mb-0!">
            {description}
          </Typography.Paragraph>
        )}

        {renderHeader?.(busy || refreshing)}

        {Boolean(readError) && (
          <ProblemNotice
            error={readError}
            onRetry={onReload ? () => void handleRefresh() : undefined}
          />
        )}

        {effectiveLoading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10">
            <Spin />
            <Typography.Text type="secondary" className="text-xs">
              加载当前顺序…
            </Typography.Text>
          </div>
        ) : (
          <>
            {currentItems.length === 1 && <Alert type="info" showIcon title={insufficientHint} />}
            <div className="max-h-[55vh] overflow-y-auto pr-1">
              <SortableOrderList
                items={currentItems}
                initialKeys={initialKeys}
                onChange={handleChange}
                disabled={locked}
                emptyDescription={emptyDescription}
                orderLabel={orderLabel}
              />
            </div>
          </>
        )}

        {Boolean(error) && !readError && (
          <ProblemNotice
            error={error}
            conflictMessage="列表顺序或数据已被他人修改"
            retryLabel={conflict ? "刷新最新顺序" : undefined}
            onRetry={conflict && onReload ? () => void handleRefresh() : undefined}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          <Typography.Text type="secondary" className="text-xs tabular-nums">
            {currentItems.length > 0
              ? changed
                ? `共 ${currentItems.length} 项 · 已调整 ${changedCount} 项`
                : `共 ${currentItems.length} 项 · 顺序未变化`
              : "共 0 项"}
          </Typography.Text>
          <Space size="small">
            <Button
              autoInsertSpace={false}
              htmlType="button"
              icon={<UndoOutlined aria-hidden="true" />}
              disabled={locked || !changed}
              onClick={handleReset}
            >
              重置顺序
            </Button>
            <Button autoInsertSpace={false} htmlType="button" disabled={busy} onClick={onClose}>
              取消
            </Button>
            <Button
              autoInsertSpace={false}
              type="primary"
              htmlType="button"
              {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
              disabled={locked || !changed}
              onClick={() => void handleSubmit()}
            >
              {busy ? "保存中…" : "保存排序"}
            </Button>
          </Space>
        </div>
      </div>
    </Modal>
  );
}
