import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { Button, Modal, Typography } from "antd";
import { type ReactElement, type ReactNode, useState } from "react";
import { ProblemNotice } from "../problem-notice";

/** 普通批量操作二次确认弹窗入参（适用于无需填写 `reason` 的批量动作）。 */
export interface BatchConfirmDialogProps {
  /** 弹窗标题（如「批量发布公告」）。 */
  title: string;
  /** 向操作者交代本次操作影响范围的说明文案。 */
  description: string;
  /** 确认按钮文案，默认「确认{title}」。 */
  confirmText?: string;
  /** 高影响操作（如下架、停用、取消置顶）使用危险主按钮样式。 */
  danger?: boolean;
  /** 确认按钮是否禁用（例如附加表单校验未通过时）。 */
  confirmDisabled?: boolean;
  /** 可选附加输入区域（例如批量发布时的可选预约发布时间）。 */
  children?: ReactNode;
  /** 确认提交动作；请求异常时会在弹窗内通过 `ProblemNotice` 展示，不自动关闭。 */
  onConfirm: () => Promise<void>;
  /** 取消或完成后的关闭回调。 */
  onCancel: () => void;
  /** 遇到整批错误（如 403/500）时的可选刷新回调。 */
  onRefresh?: () => void;
}

/**
 * 普通批量动作的二次确认弹窗。
 * 需要填写审计理由的高危批量操作（如批量删除、批量驳回）请复用 `ReasonDialog`。
 */
export function BatchConfirmDialog({
  title,
  description,
  confirmText,
  danger = false,
  confirmDisabled = false,
  children,
  onConfirm,
  onCancel,
  onRefresh,
}: BatchConfirmDialogProps): ReactElement {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  // 409 后确认框仍绑定旧版本，需返回列表刷新再选择目标。
  const blocked = busy || confirmDisabled || isConflictError(error);

  async function handleConfirm(): Promise<void> {
    if (blocked) return;
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onCancel();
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
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onCancel();
      }}
    >
      <div className="grid gap-3">
        <Typography.Paragraph type="secondary" className="mb-0!">
          {description}
        </Typography.Paragraph>
        {children}
        <ProblemNotice
          error={error}
          onRetry={
            onRefresh
              ? () => {
                  onCancel();
                  onRefresh();
                }
              : undefined
          }
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button autoInsertSpace={false} disabled={busy} onClick={onCancel}>
            取消
          </Button>
          <Button
            type="primary"
            danger={danger}
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={blocked}
            onClick={() => void handleConfirm()}
          >
            {confirmText ?? `确认${title}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
