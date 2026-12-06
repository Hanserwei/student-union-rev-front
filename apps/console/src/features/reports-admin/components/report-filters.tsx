import { reportReviewLabels } from "@student-union/domain";
import { Button } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { complianceLabels, type ReportSearch, reportAdminSearch } from "../schemas/reports-search";

export function ReportFilters({
  search,
  onChange,
}: {
  search: ReportSearch;
  onChange: (search: ReportSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      cityCode: search.cityCode ?? "",
      reviewStatus: String(search.reviewStatus ?? "ALL"),
      complianceStatus: String(search.complianceStatus ?? ""),
    },
    onSubmit: ({ value }) =>
      onChange(
        reportAdminSearch.parse({
          ...value,
          cityCode: value.cityCode.trim() || undefined,
          complianceStatus: value.complianceStatus || undefined,
          size: search.size,
          page: 0,
        }),
      ),
  });

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className="w-44">
        <form.Field name="cityCode">
          {(field) => (
            <CatalogCityField
              filter
              emptyLabel="全站"
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      </div>
      <form.AppField name="reviewStatus">
        {(field) => (
          <field.SelectControl
            label="审核状态"
            options={[
              { value: "ALL", label: "全部状态" },
              ...Object.entries(reportReviewLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        )}
      </form.AppField>
      <form.AppField name="complianceStatus">
        {(field) => (
          <field.SelectControl
            label="合规状态"
            options={[
              { value: "", label: "全部状态" },
              ...Object.entries(complianceLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        )}
      </form.AppField>
      <Button htmlType="submit" autoInsertSpace={false}>
        筛选
      </Button>
      <Button
        type="text"
        htmlType="button"
        autoInsertSpace={false}
        onClick={() => {
          form.reset({ cityCode: "", reviewStatus: "ALL", complianceStatus: "" });
          onChange({});
        }}
      >
        清空筛选
      </Button>
    </form>
  );
}
