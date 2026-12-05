import { Button } from "antd";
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
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="cityCode">
        {(field) => <field.TextControl label="城市代码" placeholder="全部城市" />}
      </form.AppField>
      <Button autoInsertSpace={false} htmlType="submit">
        筛选
      </Button>
      {cityCode && (
        <Button autoInsertSpace={false} type="text" htmlType="button" onClick={() => onChange("")}>
          清空筛选
        </Button>
      )}
    </form>
  );
}
