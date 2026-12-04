import { useStore } from "@tanstack/react-form";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { type District, saveDistrict } from "../api/regions";
import { districtFormSchema } from "../schemas/regions";

interface DistrictEditorProps {
  cityCode: string;
  district?: District | undefined;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}
export function DistrictEditor({
  cityCode,
  district,
  onClose,
  onRefresh,
}: DistrictEditorProps): ReactElement {
  const { error, submit } = useEditorSave<z.infer<typeof districtFormSchema>>(async (value) => {
    await saveDistrict(
      cityCode,
      {
        ...value,
        code: value.code.trim(),
        name: value.name.trim(),
        sortOrder: Number(value.sortOrder),
      },
      district,
    );
    await onRefresh();
  });
  const form = useEditorForm({
    defaultValues: {
      code: district?.code ?? "",
      name: district?.name ?? "",
      sortOrder: String(district?.sortOrder ?? 0),
      enabled: district?.enabled ?? true,
    },
    validators: { onSubmit: districtFormSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);
  return (
    <EditorDialog
      title={district ? "编辑行政区" : "新增行政区"}
      error={error}
      busy={busy}
      onClose={onClose}
      onRefresh={district ? onRefresh : undefined}
      onSave={() => form.handleSubmit()}
    >
      <form.AppField name="code">
        {(f) => <f.TextControl label="行政区编码" readOnly={Boolean(district)} />}
      </form.AppField>
      <form.AppField name="name">{(f) => <f.TextControl label="行政区名称" />}</form.AppField>
      <form.AppField name="sortOrder">
        {(f) => <f.TextControl label="排序" type="number" />}
      </form.AppField>
      <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用行政区" />}</form.AppField>
    </EditorDialog>
  );
}
