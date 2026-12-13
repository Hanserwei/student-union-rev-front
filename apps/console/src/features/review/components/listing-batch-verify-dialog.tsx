import { isConflictError } from "@student-union/api-client";
import { useForm, useStore } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { Alert, Form, Input, Modal, Typography } from "antd";
import { type ReactElement, useId, useState } from "react";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { BatchVerification } from "../api/listings";
import { batchVerificationSchema } from "../schemas/decision";
import { CheckField } from "./check-field";

interface ListingBatchVerifyDialogProps {
  city: string;
  labels: ReadonlyMap<string, string>;
  onDismiss: () => void;
  onRefresh: () => void;
  onConfirm: (payload: BatchVerification) => Promise<void>;
}

const confirmations = [
  ["contentLawful", "确认所选档案内容合法"],
  ["publicationAuthorized", "确认所选档案已取得发布授权"],
] as const;

/** 每次打开独立挂载，关闭或切换队列后销毁本批合规确认。 */
export function ListingBatchVerifyDialog({
  city,
  labels,
  onDismiss,
  onRefresh,
  onConfirm,
}: ListingBatchVerifyDialogProps): ReactElement {
  const noteId = useId();
  const [error, setError] = useState<unknown>();
  const conflict = isConflictError(error);
  const form = useForm({
    defaultValues: { contentLawful: false, publicationAuthorized: false, note: "" },
    validators: { onSubmit: batchVerificationSchema },
    onSubmit: async ({ value, formApi }) => {
      if (conflict) return;
      setError(undefined);
      const note = value.note.trim();
      try {
        await onConfirm({
          contentLawful: value.contentLawful,
          publicationAuthorized: value.publicationAuthorized,
          ...(note ? { note } : {}),
        });
      } catch (failure) {
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(failure) } });
        setError(failure);
      }
    },
  });
  const busy = useStore(form.store, (state) => state.isSubmitting);
  const confirmed = useStore(form.store, (state) =>
    confirmations.every(([key]) => state.values[key]),
  );

  return (
    <Modal
      open
      title="批量核验通过"
      okText="确认批量核验"
      cancelText="取消"
      confirmLoading={busy}
      okButtonProps={{ disabled: !confirmed || busy || conflict }}
      cancelButtonProps={{ disabled: busy }}
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      onCancel={onDismiss}
      onOk={() => void form.handleSubmit()}
    >
      <div className="grid min-w-0 gap-3">
        <div>
          <Typography.Text strong>
            工作城市 {city} · 已选 {labels.size} 条档案
          </Typography.Text>
          <ol
            aria-label="待核验档案"
            className="mt-2 grid max-h-40 list-decimal gap-1 overflow-y-auto pl-8 tabular-nums"
          >
            {Array.from(labels, ([id, label]) => (
              <li key={id}>
                <Link
                  from="/review/listings"
                  to="/review/listings/$listingId"
                  params={{ listingId: id }}
                  search={(prev) => ({ ...prev, reviewCity: city })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-[var(--ant-color-link)] hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <Alert
          type="info"
          showIcon
          title="批量核验通过仅将合规状态更新为「已核验」，不会自动公开；如需上架请由管理员在车库档案页执行发布。"
        />
        {confirmations.map(([name, label]) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <CheckField
                label={label}
                value={field.state.value}
                change={field.handleChange}
                errors={field.state.meta.errors}
                disabled={busy || conflict}
              />
            )}
          </form.Field>
        ))}
        <form.Field name="note">
          {(field) => {
            const issue = errorText(field.state.meta.errors);
            return (
              <Form.Item
                className="mb-4!"
                layout="vertical"
                label="审核备注（可选）"
                htmlFor={noteId}
                validateStatus={issue ? "error" : ""}
                help={issue ? <span id={`${noteId}-error`}>{issue}</span> : undefined}
              >
                <Input.TextArea
                  id={noteId}
                  rows={2}
                  maxLength={500}
                  showCount
                  disabled={busy || conflict}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-describedby={issue ? `${noteId}-error` : undefined}
                />
              </Form.Item>
            );
          }}
        </form.Field>
        <ProblemNotice
          error={error}
          onRetry={
            conflict
              ? () => {
                  onDismiss();
                  onRefresh();
                }
              : undefined
          }
        />
      </div>
    </Modal>
  );
}
