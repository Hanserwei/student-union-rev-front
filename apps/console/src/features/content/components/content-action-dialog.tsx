import { isConflictError } from "@student-union/api-client";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from "@student-union/ui";
import type { ReactElement } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { position } from "../../../lib/forms/position";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { actionLabel, type ContentAction, changeContent } from "../api/publication";
import type { ContentRow } from "../api/queries";
import type { ContentKind } from "../schemas/kinds";
import { utcInput, utcIso } from "../schemas/time";

export interface ActionSelection {
  action: ContentAction;
  row: ContentRow;
}
interface Props extends ActionSelection {
  kind: ContentKind;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onSaved: () => Promise<void>;
}
export function ContentActionDialog({
  kind,
  action,
  row,
  onClose,
  onRefresh,
  onSaved,
}: Props): ReactElement {
  const schedule = action === "publish" && kind !== "faqs";
  const label = actionLabel(action, row);
  const { error, submit } = useEditorSave(async (v: { publishedAt: string; pinOrder: string }) => {
    await changeContent(
      kind,
      row,
      action,
      v.publishedAt ? utcIso(v.publishedAt) : null,
      Number(v.pinOrder),
    );
    await onSaved();
  });
  const form = useEditorForm({
    defaultValues: { publishedAt: "", pinOrder: String(row.pinOrder) },
    validators: {
      onSubmit: z.object({ publishedAt: utcInput.or(z.literal("")), pinOrder: position }),
    },
    onSubmit: submit,
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !form.state.isSubmitting) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle className="font-semibold">
          {label}
          {row.title}
        </DialogTitle>
        <DialogDescription>
          {row.city || "全站"} · 版本 {row.version}
          {schedule && "。留空立即发布，预约时间是公开可见的起点。"}
        </DialogDescription>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.state.isSubmitting && !isConflictError(error)) void form.handleSubmit();
          }}
        >
          {schedule && (
            <form.AppField name="publishedAt">
              {(f) => <f.TextControl type="datetime-local" label="预约发布时间（UTC，可选）" />}
            </form.AppField>
          )}
          {action === "pin" && (
            <form.AppField name="pinOrder">
              {(f) => <f.TextControl label="置顶顺序" type="number" />}
            </form.AppField>
          )}
          <ProblemNotice
            error={error}
            onRetry={isConflictError(error) ? () => void onRefresh() : undefined}
          />
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(busy) => (
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
                  取消
                </Button>
                <Button type="submit" disabled={busy || isConflictError(error)}>
                  确认{label}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
