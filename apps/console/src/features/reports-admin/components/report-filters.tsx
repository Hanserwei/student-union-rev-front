import { reportReviewLabels } from "@student-union/domain";
import { Button } from "@student-union/ui";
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
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="cityCode">
        {(f) => <f.TextControl label="城市代码" placeholder="全站" />}
      </form.AppField>
      <form.AppField name="reviewStatus">
        {(f) => (
          <f.SelectControl
            label="审核状态"
            options={[
              { value: "ALL", label: "全部状态" },
              ...Object.entries(reportReviewLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        )}
      </form.AppField>
      <form.AppField name="complianceStatus">
        {(f) => (
          <f.SelectControl
            label="合规状态"
            options={[
              { value: "", label: "全部状态" },
              ...Object.entries(complianceLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        )}
      </form.AppField>
      <Button variant="outline" type="submit">
        筛选
      </Button>
      <Button
        variant="ghost"
        type="button"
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
