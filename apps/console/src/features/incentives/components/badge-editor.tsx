import { useStore } from "@tanstack/react-form";
import { Typography } from "antd";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { type Badge, reviseBadge } from "../api/config";
import { badgeSchema, thresholdHint } from "../schemas/config";

interface Props {
  code: string;
  row: Badge;
  ladder: Badge[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export function BadgeEditor({ code, row, ladder, onClose, onRefresh }: Props): ReactElement {
  const schema = badgeSchema(row.tierLevel, ladder);
  const { submit, error } = useEditorSave<z.input<typeof schema>>(async (v) => {
    await reviseBadge(code, {
      ...v,
      name: v.name.trim(),
      description: v.description.trim(),
      iconKey: v.iconKey.trim(),
      requiredReputation: Number(v.requiredReputation),
      expectedVersion: row.version,
    });
    await onRefresh();
  });
  const form = useEditorForm({
    defaultValues: {
      name: row.name ?? "",
      description: row.description ?? "",
      iconKey: row.iconKey ?? "",
      enabled: row.enabled,
      requiredReputation: String(row.tierLevel === 1 ? 0 : row.requiredReputation),
    },
    validators: { onSubmit: schema },
    onSubmit: submit,
  });

  return (
    <EditorDialog
      title={`编辑第 ${row.tierLevel} 级徽章`}
      error={error}
      busy={useStore(form.store, (s) => s.isSubmitting)}
      onClose={onClose}
      onSave={() => form.handleSubmit()}
      onRefresh={onRefresh}
    >
      <Typography.Paragraph type="secondary" className="mb-0!">
        {thresholdHint}。
      </Typography.Paragraph>
      <form.AppField name="name">{(f) => <f.TextControl label="徽章名称" />}</form.AppField>
      <form.AppField name="description">
        {(f) => <f.TextControl label="徽章说明" multiline />}
      </form.AppField>
      <form.AppField name="iconKey">{(f) => <f.TextControl label="图标键" />}</form.AppField>
      <form.AppField name="requiredReputation">
        {(f) => <f.TextControl label="信誉门槛" type="number" readOnly={row.tierLevel === 1} />}
      </form.AppField>
      <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用徽章" />}</form.AppField>
    </EditorDialog>
  );
}
