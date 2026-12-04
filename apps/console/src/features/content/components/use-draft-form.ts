import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { type DraftValues, draftSchema } from "../schemas/draft";
import type { ContentKind } from "../schemas/kinds";

export function useDraftForm(
  kind: ContentKind,
  initial: DraftValues,
  onSave: (values: DraftValues) => Promise<void>,
) {
  const save = useEditorSave(onSave, (path) =>
    path.replace(/^(topics|keywords|referencedListingCodes)\[\d+\].*$/, "$1"),
  );
  const form = useEditorForm({
    defaultValues: initial,
    validators: { onSubmit: draftSchema(kind) },
    onSubmit: save.submit,
  });
  return { form, error: save.error };
}
export type DraftForm = ReturnType<typeof useDraftForm>["form"];
