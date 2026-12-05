import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { Button, Modal } from "antd";
import type { ReactElement, ReactNode } from "react";
import { ProblemNotice } from "../problem-notice";

interface EditorDialogProps {
  title: string;
  confirmLabel?: string;
  destructive?: boolean;
  children: ReactNode;
  onClose: () => void;
  onRefresh?: (() => Promise<void>) | undefined;
  onSave: () => Promise<void>;
  busy: boolean;
  error: unknown;
}

export function EditorDialog({
  title,
  confirmLabel = "保存",
  destructive,
  children,
  onClose,
  onRefresh,
  onSave,
  busy,
  error,
}: EditorDialogProps): ReactElement {
  const stale = Boolean(onRefresh) && isConflictError(error);
  return (
    <Modal
      open
      title={title}
      width={560}
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="mt-3 grid gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !stale) void onSave();
        }}
      >
        {children}
        {Boolean(error) && <ProblemNotice error={error} onRetry={stale ? onRefresh : undefined} />}
        <div className="flex justify-end gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          <Button autoInsertSpace={false} htmlType="button" disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button
            autoInsertSpace={false}
            type="primary"
            danger={Boolean(destructive)}
            htmlType="submit"
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={busy || stale}
          >
            {busy ? "提交中…" : confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
