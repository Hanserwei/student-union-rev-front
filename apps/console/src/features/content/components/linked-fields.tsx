import { Button, FieldError } from "@student-union/ui";
import type { ReactElement } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import type { DraftForm } from "./use-draft-form";

interface Props {
  form: DraftForm;
  name: "externalLinks" | "links";
}
export function LinkedFields({ form, name }: Props): ReactElement {
  return (
    <form.Field name={name} mode="array">
      {(array) => (
        <fieldset className="grid gap-2 rounded-xl border bg-card p-4">
          <legend className="px-1 text-sm font-semibold">外部链接</legend>
          {array.state.value.map((row, i) => (
            <div className="grid items-end gap-2 sm:grid-cols-[1fr_2fr_auto]" key={row.key}>
              <form.AppField name={`${name}[${i}].label`}>
                {(f) => <f.TextControl label={`链接名称 ${i + 1}`} />}
              </form.AppField>
              <form.AppField name={`${name}[${i}].url`}>
                {(f) => <f.TextControl label={`HTTPS 链接 ${i + 1}`} type="url" />}
              </form.AppField>
              <Button type="button" variant="ghost" onClick={() => array.removeValue(i)}>
                移除链接 {i + 1}
              </Button>
            </div>
          ))}
          <FieldError>{errorText(array.state.meta.errors)}</FieldError>
          <Button
            className="justify-self-start"
            type="button"
            variant="outline"
            onClick={() => array.pushValue({ key: crypto.randomUUID(), label: "", url: "" })}
          >
            添加外链
          </Button>
        </fieldset>
      )}
    </form.Field>
  );
}
