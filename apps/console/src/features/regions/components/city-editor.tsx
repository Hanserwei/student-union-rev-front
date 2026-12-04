import { useStore } from "@tanstack/react-form";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { type City, saveCity } from "../api/regions";
import { cityFormSchema } from "../schemas/regions";

interface CityEditorProps {
  city?: City | undefined;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}
export function CityEditor({ city, onClose, onRefresh }: CityEditorProps): ReactElement {
  const { error, submit } = useEditorSave<z.infer<typeof cityFormSchema>>(async (value) => {
    await saveCity(
      {
        ...value,
        name: value.name.trim(),
        siteDomain: value.siteDomain.trim(),
        sortOrder: Number(value.sortOrder),
        supportContactUrl: value.supportContactUrl.trim() || null,
      },
      city,
    );
    await onRefresh();
  });
  const form = useEditorForm({
    defaultValues: {
      code: city?.code ?? "",
      name: city?.name ?? "",
      siteDomain: city?.siteDomain ?? "",
      supportContactUrl: city?.supportContactUrl ?? "",
      sortOrder: String(city?.sortOrder ?? 0),
      enabled: city?.enabled ?? false,
    },
    validators: { onSubmit: cityFormSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);
  return (
    <EditorDialog
      title={city ? "编辑城市" : "新建城市"}
      error={error}
      busy={busy}
      onClose={onClose}
      onRefresh={city ? onRefresh : undefined}
      onSave={() => form.handleSubmit()}
    >
      <form.AppField name="code">
        {(f) => <f.TextControl label="城市代码" readOnly={Boolean(city)} />}
      </form.AppField>
      <form.AppField name="name">{(f) => <f.TextControl label="城市名称" />}</form.AppField>
      <form.AppField name="siteDomain">
        {(f) => <f.TextControl label="站点域名" placeholder="cd.example.org" />}
      </form.AppField>
      <form.AppField name="supportContactUrl">
        {(f) => <f.TextControl label="客服入口（选填）" type="url" />}
      </form.AppField>
      <form.AppField name="sortOrder">
        {(f) => <f.TextControl label="排序" type="number" />}
      </form.AppField>
      {!city && (
        <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用站点" />}</form.AppField>
      )}
    </EditorDialog>
  );
}
