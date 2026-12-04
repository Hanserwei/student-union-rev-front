import { useState } from "react";
import { remoteFieldErrors } from "./field-errors";

interface EditorSubmission<T> {
  value: T;
  formApi: { setErrorMap: (map: { onSubmit: { fields: Record<string, string[]> } }) => void };
}
export function useEditorSave<T>(
  save: (value: T) => Promise<void>,
  fieldName?: (path: string) => string,
): {
  error: unknown;
  submit: (input: EditorSubmission<T>) => Promise<void>;
} {
  const [error, setError] = useState<unknown>();
  async function submit({ value, formApi }: EditorSubmission<T>): Promise<void> {
    setError(undefined);
    try {
      await save(value);
    } catch (failure) {
      formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(failure, fieldName) } });
      setError(failure);
    }
  }
  return { error, submit };
}
