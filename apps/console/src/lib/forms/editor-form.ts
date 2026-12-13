import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "./context";
import { DateControl } from "./date-control";
import { SelectControl } from "./select-control";
import { TextControl } from "./text-control";
import { ToggleControl } from "./toggle-control";

export const { useAppForm: useEditorForm, withForm: withEditorForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { DateControl, SelectControl, TextControl, ToggleControl },
  formComponents: {},
});
