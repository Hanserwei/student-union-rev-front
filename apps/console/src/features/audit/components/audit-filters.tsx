import { Button } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { useEditorForm } from "../../../lib/forms/editor-form";
import {
  type AuditSearch,
  applyAuditFilters,
  auditFilterSchema,
  auditFilterValues,
} from "../schemas/search";

interface AuditFiltersProps {
  search: AuditSearch;
  onChange: (next: AuditSearch) => void;
}

const textFields = [
  ["actorUserId", "操作者 ID"],
  ["module", "模块"],
  ["action", "动作"],
  ["targetType", "目标类型"],
  ["targetId", "目标 ID"],
] as const;

export function AuditFilters({ search, onChange }: AuditFiltersProps): ReactElement {
  const form = useEditorForm({
    defaultValues: auditFilterValues(search),
    validators: { onSubmit: auditFilterSchema(search) },
    onSubmit: ({ value }) => onChange(applyAuditFilters(value, search)),
  });

  return (
    <form
      aria-label="筛选审计日志"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      {textFields.map(([name, label]) => (
        <form.AppField key={name} name={name}>
          {(field) => <field.TextControl label={label} />}
        </form.AppField>
      ))}
      <form.Field name="cityCode">
        {(field) => (
          <CatalogCityField filter value={field.state.value} onChange={field.handleChange} />
        )}
      </form.Field>
      <form.AppField name="from">
        {(field) => <field.DateControl label="开始时间（本地，含）" timeZone="local" />}
      </form.AppField>
      <form.AppField name="to">
        {(field) => <field.DateControl label="结束时间（本地，不含）" timeZone="local" />}
      </form.AppField>
      <div className="col-span-full flex flex-wrap justify-end gap-2">
        <Button
          type="text"
          htmlType="button"
          autoInsertSpace={false}
          onClick={() => {
            form.reset(auditFilterValues({}));
            onChange({});
          }}
        >
          清空筛选
        </Button>
        <Button type="primary" htmlType="submit" autoInsertSpace={false}>
          筛选
        </Button>
      </div>
    </form>
  );
}
