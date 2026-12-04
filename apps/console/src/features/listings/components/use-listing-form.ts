import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { type ListingValues, listingFormSchema } from "../schemas/profile";
export function useListingForm(
  initial: ListingValues,
  onSave: (v: ListingValues) => Promise<void>,
) {
  const { error, submit } = useEditorSave(onSave);
  const form = useEditorForm({
    defaultValues: initial,
    validators: { onSubmit: listingFormSchema },
    onSubmit: submit,
  });
  return { form, error };
}
export type ListingForm = ReturnType<typeof useListingForm>["form"];
