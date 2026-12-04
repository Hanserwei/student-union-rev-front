import { useStore } from "@tanstack/react-form";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { syncProgress } from "../api/config";
import { progressSchema } from "../schemas/config";

interface Props {
  taskId: string;
  title: string;
  onClose: () => void;
  onSaved: () => void;
}
export function TaskProgressDialog({ taskId, title, onClose, onSaved }: Props): ReactElement {
  const { submit, error } = useEditorSave<z.input<typeof progressSchema>>(async (v) => {
    await syncProgress(taskId, v.userId, Number(v.observed));
    onSaved();
  });
  const form = useEditorForm({
    defaultValues: { userId: "", observed: "" },
    validators: { onSubmit: progressSchema },
    onSubmit: submit,
  });
  return (
    <EditorDialog
      title="同步会员任务进度"
      error={error}
      busy={useStore(form.store, (s) => s.isSubmitting)}
      onSave={() => form.handleSubmit()}
      onClose={onClose}
    >
      <p className="text-sm text-muted-foreground">任务 · {title}</p>
      <form.AppField name="userId">{(f) => <f.TextControl label="会员 UUID" />}</form.AppField>
      <form.AppField name="observed">
        {(f) => <f.TextControl label="累计观测值" type="number" />}
      </form.AppField>
    </EditorDialog>
  );
}
