import { ApiProblemError, isConflictError } from "@student-union/api-client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  FieldError,
  Textarea,
} from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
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
}: ReasonDialogProps): ReactElement {
  const id = useId();
  // 确认框打开时固定操作及其读取版本，后台刷新不能替用户接受新版资料。
  const pending = useRef(onConfirm);
  const [open, setOpen] = useState(Boolean(onDismiss));
  function close(): void {
    setOpen(false);
    onDismiss?.();
  }
  const [error, setError] = useState<unknown>();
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
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (form.state.isSubmitting) return;
        if (next) {
          pending.current = onConfirm;
          form.reset();
          setError(undefined);
          setOpen(true);
        } else close();
      }}
    >
      {!onDismiss && (
        <DialogTrigger disabled={disabled} render={<Button variant="outline" />}>
          {title}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogTitle className="font-semibold">{title}</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {description ?? "操作理由将随本次决定保存。"}
        </DialogDescription>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.Field name="reason">
            {(field) => (
              <>
                <label htmlFor={id}>操作理由</label>
                <Textarea
                  id={id}
                  value={field.state.value}
                  maxLength={500}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
                <FieldError>
                  {field.state.meta.errors
                    .map((e) => (typeof e === "string" ? e : e?.message))
                    .join("；")}
                </FieldError>
              </>
            )}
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
          <form.Subscribe selector={(state) => [state.isSubmitting, state.values.reason] as const}>
            {([busy, reason]) => (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" type="button" disabled={busy} onClick={close}>
                  取消
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={
                    disabled ||
                    busy ||
                    isConflictError(error) ||
                    !schema.safeParse({ reason }).success
                  }
                >
                  确认{title}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
