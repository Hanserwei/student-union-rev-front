import { useQuery } from "@tanstack/react-query";
import { Button, Form, Select, Typography } from "antd";
import { type ReactElement, useId } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { ProblemNotice } from "../../../lib/problem-notice";
import { auditFacetsOptions } from "../api/audit-logs";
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

function buildFacetOptions(
  values: readonly string[] | undefined,
  current: string,
): { value: string; label: string }[] {
  const unique = new Set(values ?? []);
  // 网址深链可能携带尚未出现在聚合列表中的自定义值，保留为可回显选项避免静默丢失。
  if (current) unique.add(current);
  return Array.from(unique, (value) => ({ value, label: value }));
}

function FacetSelect({
  label,
  value,
  options,
  loading,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  loading: boolean;
  onChange: (next: string) => void;
  onBlur: () => void;
}): ReactElement {
  const id = useId();
  return (
    <Form.Item layout="vertical" label={label} htmlFor={id} className="mb-0! min-w-0">
      <Select<string | null>
        id={id}
        className="w-full"
        allowClear
        placeholder={`全部${label}`}
        loading={loading}
        value={value || null}
        options={options}
        showSearch={{ optionFilterProp: "label" }}
        onBlur={onBlur}
        onChange={(next) => onChange(next ?? "")}
      />
    </Form.Item>
  );
}

export function AuditFilters({ search, onChange }: AuditFiltersProps): ReactElement {
  const facets = useQuery(auditFacetsOptions);
  const form = useEditorForm({
    defaultValues: auditFilterValues(search),
    validators: { onSubmit: auditFilterSchema(search) },
    onSubmit: ({ value }) => onChange(applyAuditFilters(value, search)),
  });

  const facetFields = [
    ["module", "模块", facets.data?.modules],
    ["action", "动作", facets.data?.actions],
    ["targetType", "目标类型", facets.data?.targetTypes],
  ] as const;

  return (
    <form
      aria-label="筛选审计日志"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      {facets.isError && (
        <section aria-label="审计筛选选项加载失败" className="col-span-full grid gap-1">
          <Typography.Text strong>审计筛选选项加载失败</Typography.Text>
          <ProblemNotice error={facets.error} onRetry={() => void facets.refetch()} />
        </section>
      )}
      <form.AppField name="actorUserId">
        {(field) => <field.TextControl label="操作者 ID" />}
      </form.AppField>
      {facetFields.map(([name, label, values]) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <FacetSelect
              label={label}
              value={field.state.value}
              options={buildFacetOptions(values, field.state.value)}
              loading={facets.isFetching}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
            />
          )}
        </form.Field>
      ))}
      <form.AppField name="targetId">
        {(field) => <field.TextControl label="目标 ID" />}
      </form.AppField>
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
        <Button type="primary" htmlType="submit" autoInsertSpace={false}>
          筛选
        </Button>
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
      </div>
    </form>
  );
}
