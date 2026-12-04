import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "./context";
import { SelectControl } from "./select-control";
import { TextControl } from "./text-control";
import { ToggleControl } from "./toggle-control";

export const { useAppForm: useEditorForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { SelectControl, TextControl, ToggleControl },
  formComponents: {},
});
