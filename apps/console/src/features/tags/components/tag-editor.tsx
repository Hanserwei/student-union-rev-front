import { useStore } from "@tanstack/react-form";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { saveTag, type Tag, type TagGroup } from "../api/tags";
import { tagSchema } from "../schemas/tags";

interface TagEditorProps {
  groupId: string;
  groups: TagGroup[];
  tag?: Tag | undefined;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}
export function TagEditor({
  groupId,
  groups,
  tag,
  onClose,
  onRefresh,
}: TagEditorProps): ReactElement {
  const { submit, error } = useEditorSave<z.infer<typeof tagSchema>>(async (value) => {
    await saveTag(
      {
        ...value,
        code: value.code.trim(),
        name: value.name.trim(),
        supportNote: value.supportNote.trim() || null,
        sortOrder: Number(value.sortOrder),
      },
      tag,
    );
    await onRefresh();
  });
  const form = useEditorForm({
    defaultValues: {
      code: tag?.code ?? "",
      name: tag?.name ?? "",
      groupId: tag?.groupId ?? groupId,
      sortOrder: String(tag?.sortOrder ?? 0),
      description: tag?.description ?? "",
      supportNote: tag?.supportNote ?? "",
      quickFilter: tag?.quickFilter ?? false,
      enabled: tag?.enabled ?? true,
    },
    validators: { onSubmit: tagSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);
  return (
    <EditorDialog
      title={tag ? "编辑标签" : "新增标签"}
      busy={busy}
      error={error}
      onRefresh={tag ? onRefresh : undefined}
      onClose={onClose}
      onSave={() => form.handleSubmit()}
    >
      <form.AppField name="groupId">
        {(f) => (
          <f.SelectControl
            label="所属标签组"
            options={groups.flatMap((g) =>
              g.id ? [{ value: g.id, label: g.name ?? g.code ?? g.id }] : [],
            )}
          />
        )}
      </form.AppField>
      <form.AppField name="code">{(f) => <f.TextControl label="标签编码" />}</form.AppField>
      <form.AppField name="name">{(f) => <f.TextControl label="标签名称" />}</form.AppField>
      <form.AppField name="description">
        {(f) => <f.TextControl label="说明" multiline />}
      </form.AppField>
      <form.AppField name="supportNote">
        {(f) => <f.TextControl label="扶持说明（选填）" multiline />}
      </form.AppField>
      <form.AppField name="sortOrder">
        {(f) => <f.TextControl label="排序" type="number" />}
      </form.AppField>
      <form.AppField name="quickFilter">
        {(f) => <f.ToggleControl label="用作快捷筛选" />}
      </form.AppField>
      <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用标签" />}</form.AppField>
    </EditorDialog>
  );
}
