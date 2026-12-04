import { isConflictError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { z } from "zod";
import { displayCodeSchema, pathSegment } from "../../../lib/catalog-validation";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";

interface ActionProps {
  label: string;
  action: string;
  field: "aliasCode" | "newDisplayCode";
  run: (v: string) => Promise<void>;
  refresh: () => void;
}
export function OperationForm({ label, action, field, run, refresh }: ActionProps): ReactElement {
  const { submit, error } = useEditorSave(
    async (v: { aliasCode: string; newDisplayCode: string }) => run(v[field].trim()),
  );
  const form = useEditorForm({
    defaultValues: { aliasCode: "", newDisplayCode: "" },
    validators: {
      onSubmit: z.object({
        aliasCode: field === "aliasCode" ? pathSegment : z.string(),
        newDisplayCode: field === "newDisplayCode" ? displayCodeSchema : z.string(),
      }),
    },
    onSubmit: submit,
  });
  return (
    <form
      className="grid gap-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!isConflictError(error) && !form.state.isSubmitting) void form.handleSubmit();
      }}
    >
      <form.AppField name={field}>{(f) => <f.TextControl label={label} />}</form.AppField>
      <ProblemNotice error={error} onRetry={refresh} />
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(busy) => (
          <Button
            className="justify-self-start"
            type="submit"
            variant="outline"
            disabled={busy || isConflictError(error)}
          >
            {action}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
