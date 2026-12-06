import { LoadingOutlined } from "@ant-design/icons";
import { ApiProblemError, isConflictError } from "@student-union/api-client";
import { useForm } from "@tanstack/react-form";
import { Button, Form, Input, Modal, Tooltip, Typography } from "antd";
import { type ReactElement, useId, useRef, useState } from "react";
import { z } from "zod";
import { ProblemNotice } from "./problem-notice";

interface ReasonDialogProps {
  title: string;
  /** 由行菜单挂载的确认框直接打开，关闭时交还给菜单所在页面。 */
  onDismiss?: () => void;
  description?: string;
  conflictMessage?: string;
  onConfirm: (reason: string) => Promise<void>;
  onRefresh?: () => void;
  disabled?: boolean;
  /** 以危险按钮样式渲染独立触发按钮（用于详情页删除等高危操作）。 */
  danger?: boolean;
  /** 独立触发按钮禁用时通过 Tooltip 展示引导文案。 */
  disabledReason?: string;
}

const schema = z.object({
  reason: z.string().trim().min(1, "请填写操作理由").max(500, "理由最多 500 字"),
});

export function ReasonDialog({
  title,
  onDismiss,
  description,
  onConfirm,
  onRefresh,
  conflictMessage,
  disabled,
  danger,
  disabledReason,
}: ReasonDialogProps): ReactElement {
  const id = useId();
  // 确认框打开时固定操作及其读取版本，后台刷新不能替用户接受新版资料。
  const pending = useRef(onConfirm);
  const [open, setOpen] = useState(Boolean(onDismiss));
  const [error, setError] = useState<unknown>();

  function close(): void {
    setOpen(false);
    onDismiss?.();
  }

  const form = useForm({
    defaultValues: { reason: "" },
    validators: { onSubmit: schema },
    onSubmit: async ({ value, formApi }) => {
      if (disabled || isConflictError(error)) return;
      setError(undefined);
      try {
        await pending.current(value.reason.trim());
        close();
      } catch (failure) {
        if (failure instanceof ApiProblemError && failure.status < 500) {
          const messages = failure.fieldErrors
            .filter((issue) => issue.field === "reason")
            .map((issue) => issue.message)
            .join("；");
          if (messages) formApi.setErrorMap({ onSubmit: { fields: { reason: messages } } });
        }
        setError(failure);
      }
    },
  });

  function openDialog(): void {
    pending.current = onConfirm;
    form.reset();
    setError(undefined);
    setOpen(true);
  }

  const triggerButton = !onDismiss ? (
    <Button
      autoInsertSpace={false}
      danger={Boolean(danger)}
      disabled={Boolean(disabled)}
      onClick={openDialog}
    >
      {title}
    </Button>
  ) : null;

  return (
    <>
      {triggerButton &&
        (disabled && disabledReason ? (
          <Tooltip title={disabledReason}>
            <span className="inline-block">{triggerButton}</span>
          </Tooltip>
        ) : (
          triggerButton
        ))}
      {open && (
        <form.Subscribe selector={(state) => [state.isSubmitting, state.values.reason] as const}>
          {([busy, reason]) => (
            <Modal
              open
              title={title}
              destroyOnHidden
              closable={!busy}
              keyboard={!busy}
              mask={{ closable: false }}
              footer={null}
              onCancel={() => {
                if (!busy) close();
              }}
            >
              <Typography.Paragraph type="secondary" className="mb-3!">
                {description ?? "操作理由将随本次决定保存。"}
              </Typography.Paragraph>
              <form
                className="grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void form.handleSubmit();
                }}
              >
                <form.Field name="reason">
                  {(field) => {
                    const issue = field.state.meta.errors
                      .map((e) => (typeof e === "string" ? e : e?.message))
                      .filter(Boolean)
                      .join("；");
                    return (
                      <Form.Item
                        layout="vertical"
                        label="操作理由"
                        htmlFor={id}
                        className="mb-0!"
                        validateStatus={issue ? "error" : ""}
                        {...(issue ? { help: issue } : {})}
                      >
                        <Input.TextArea
                          id={id}
                          rows={4}
                          showCount
                          maxLength={500}
                          value={field.state.value}
                          status={issue ? "error" : ""}
                          onChange={(event) => field.handleChange(event.target.value)}
                          onBlur={field.handleBlur}
                        />
                      </Form.Item>
                    );
                  }}
                </form.Field>
                <ProblemNotice
                  error={error}
                  conflictMessage={conflictMessage}
                  onRetry={
                    isConflictError(error) && onRefresh
                      ? () => {
                          close();
                          onRefresh();
                        }
                      : undefined
                  }
                />
                <div className="flex justify-end gap-2 pt-1">
                  <Button autoInsertSpace={false} htmlType="button" disabled={busy} onClick={close}>
                    取消
                  </Button>
                  <Button
                    autoInsertSpace={false}
                    type="primary"
                    danger
                    htmlType="submit"
                    {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
                    disabled={
                      Boolean(disabled) ||
                      busy ||
                      isConflictError(error) ||
                      !schema.safeParse({ reason }).success
                    }
                  >
                    确认{title}
                  </Button>
                </div>
              </form>
            </Modal>
          )}
        </form.Subscribe>
      )}
    </>
  );
}
