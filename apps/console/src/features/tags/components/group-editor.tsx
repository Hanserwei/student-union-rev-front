import { useStore } from "@tanstack/react-form";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { saveGroup, type TagGroup } from "../api/tags";
import { groupSchema } from "../schemas/tags";

interface GroupEditorProps {
  group?: TagGroup | undefined;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}
export function GroupEditor({ group, onClose, onRefresh }: GroupEditorProps): ReactElement {
  const { submit, error } = useEditorSave<z.infer<typeof groupSchema>>(async (value) => {
    await saveGroup(
      {
        ...value,
        code: value.code.trim(),
        name: value.name.trim(),
        sortOrder: Number(value.sortOrder),
      },
      group,
    );
    await onRefresh();
  });
  const form = useEditorForm({
    defaultValues: {
      code: group?.code ?? "",
      name: group?.name ?? "",
      sortOrder: String(group?.sortOrder ?? 0),
      multiSelect: group?.multiSelect ?? false,
      enabled: group?.enabled ?? true,
    },
    validators: { onSubmit: groupSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);
  return (
    <EditorDialog
      title={group ? "编辑标签组" : "新建标签组"}
      busy={busy}
      error={error}
      onRefresh={group ? onRefresh : undefined}
      onClose={onClose}
      onSave={() => form.handleSubmit()}
    >
      <form.AppField name="code">{(f) => <f.TextControl label="分组编码" />}</form.AppField>
      <form.AppField name="name">{(f) => <f.TextControl label="分组名称" />}</form.AppField>
      <form.AppField name="sortOrder">
        {(f) => <f.TextControl label="排序" type="number" />}
      </form.AppField>
      <form.AppField name="multiSelect">
        {(f) => <f.ToggleControl label="允许多选" />}
      </form.AppField>
      <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用分组" />}</form.AppField>
    </EditorDialog>
  );
}
