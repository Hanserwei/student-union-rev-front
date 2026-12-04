import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";

export function CityFilter({
  cityCode,
  onChange,
}: {
  cityCode: string;
  onChange: (value: string) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: { cityCode },
    onSubmit: ({ value }) => onChange(value.cityCode.trim()),
  });
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="cityCode">
        {(f) => <f.TextControl label="城市代码" placeholder="全部城市" />}
      </form.AppField>
      <Button variant="outline" type="submit">
        筛选
      </Button>
      {cityCode && (
        <Button variant="ghost" type="button" onClick={() => onChange("")}>
          清空筛选
        </Button>
      )}
    </form>
  );
}
