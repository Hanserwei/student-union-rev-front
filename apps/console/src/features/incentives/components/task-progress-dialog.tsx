import { useStore } from "@tanstack/react-form";
import { Descriptions, Progress } from "antd";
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
  targetValue?: number;
  onClose: () => void;
  onSaved: () => void;
}

export function TaskProgressDialog({
  taskId,
  title,
  targetValue,
  onClose,
  onSaved,
}: Props): ReactElement {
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
      <Descriptions
        size="small"
        column={targetValue !== undefined ? 2 : 1}
        className="tabular-nums"
        items={[
          { key: "title", label: "任务", children: title },
          ...(targetValue !== undefined
            ? [{ key: "targetValue", label: "目标值", children: targetValue }]
            : []),
        ]}
      />
      <form.AppField name="userId">{(f) => <f.TextControl label="会员 UUID" />}</form.AppField>
      <form.AppField name="observed">
        {(f) => <f.TextControl label="累计观测值" type="number" />}
      </form.AppField>
      {targetValue !== undefined && targetValue > 0 && (
        <form.Subscribe selector={(s) => s.values.observed}>
          {(observed) => {
            const numeric = Number(observed);
            const percent =
              observed !== "" && Number.isFinite(numeric) && numeric >= 0
                ? Math.min(100, Math.round((numeric / targetValue) * 100))
                : 0;
            return <Progress percent={percent} size="small" />;
          }}
        </form.Subscribe>
      )}
    </EditorDialog>
  );
}
