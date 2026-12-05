import { reportReviewLabels } from "@student-union/domain";
import { Button } from "antd";
import type { ReactElement } from "react";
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
      <form.AppField name="cityCode">
        {(field) => <field.TextControl label="城市代码" placeholder="全站" />}
      </form.AppField>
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
