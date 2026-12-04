import { Button, FieldError } from "@student-union/ui";
import type { ReactElement } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import type { DraftForm } from "./use-draft-form";

export function MediaFields({ form }: { form: DraftForm }): ReactElement {
  return (
    <form.Field name="media" mode="array">
      {(array) => (
        <fieldset className="grid gap-2 rounded-xl border bg-card p-4">
          <legend className="px-1 text-sm font-semibold">附加媒体</legend>
          {array.state.value.map((row, i) => (
            <div
              className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_auto]"
              key={row.key}
            >
              <form.AppField name={`media[${i}].mediaType`}>
                {(f) => (
                  <f.SelectControl
                    label={`媒体类型 ${i + 1}`}
                    options={[
                      { value: "IMAGE", label: "图片" },
                      { value: "VIDEO", label: "视频" },
                    ]}
                  />
                )}
              </form.AppField>
              <form.AppField name={`media[${i}].url`}>
                {(f) => <f.TextControl label={`媒体 HTTPS 地址 ${i + 1}`} type="url" />}
              </form.AppField>
              <form.AppField name={`media[${i}].thumbnailUrl`}>
                {(f) => <f.TextControl label={`媒体缩略图 ${i + 1}（可选）`} type="url" />}
              </form.AppField>
              <Button type="button" variant="ghost" onClick={() => array.removeValue(i)}>
                移除媒体 {i + 1}
              </Button>
            </div>
          ))}
          <FieldError>{errorText(array.state.meta.errors)}</FieldError>
          <Button
            className="justify-self-start"
            type="button"
            variant="outline"
            onClick={() =>
              array.pushValue({
                key: crypto.randomUUID(),
                mediaType: "IMAGE",
                url: "",
                thumbnailUrl: "",
              })
            }
          >
            添加媒体
          </Button>
        </fieldset>
      )}
    </form.Field>
  );
}
