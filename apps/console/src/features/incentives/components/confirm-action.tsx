import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Modal, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface Props {
  title: string;
  description: string;
  confirm: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  onRefresh?: () => Promise<void>;
  conflictHint?: string;
}

export function ConfirmAction({
  title,
  description,
  confirm,
  onConfirm,
  onClose,
  onRefresh,
  conflictHint,
}: Props): ReactElement {
  const mutation = useMutation({ mutationFn: onConfirm, onSuccess: onClose });
  const conflict = isConflictError(mutation.error);

  return (
    <Modal
      open
      title={title}
      destroyOnHidden
      closable={!mutation.isPending}
      keyboard={!mutation.isPending}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <div className="mt-3 grid gap-3">
        <Typography.Paragraph type="secondary" className="mb-0!">
          {description}
        </Typography.Paragraph>
        {conflict && conflictHint && <Alert type="warning" showIcon title={conflictHint} />}
        <ProblemNotice
          error={mutation.error}
          onRetry={conflict && onRefresh ? () => void onRefresh() : undefined}
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button
            htmlType="button"
            autoInsertSpace={false}
            onClick={onClose}
            disabled={mutation.isPending}
          >
            取消
          </Button>
          <Button
            type="primary"
            autoInsertSpace={false}
            {...(mutation.isPending ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || conflict}
          >
            {mutation.isPending ? "处理中…" : confirm}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
