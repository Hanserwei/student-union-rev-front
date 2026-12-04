import { roleLabels } from "@student-union/domain";
import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { statusLabels, type UserSearch, userSearch } from "../schemas/search";

export function UserFilters({
  search,
  onChange,
}: {
  search: UserSearch;
  onChange: (next: UserSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      q: search.q ?? "",
      status: String(search.status ?? ""),
      role: String(search.role ?? ""),
      telegramBound: String(search.telegramBound ?? ""),
      reviewCityCode: search.reviewCityCode ?? "",
    },
    onSubmit: ({ value }) => onChange(userSearch.parse({ ...value, size: search.size, page: 0 })),
  });
  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-3 lg:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="q">
        {(f) => <f.TextControl label="搜索会员" placeholder="用户名 / 昵称 / ID" />}
      </form.AppField>
      <form.AppField name="status">
        {(f) => (
          <f.SelectControl label="账号状态" options={selectOptions(statusLabels, "全部状态")} />
        )}
      </form.AppField>
      <form.AppField name="role">
        {(f) => <f.SelectControl label="角色" options={selectOptions(roleLabels, "全部角色")} />}
      </form.AppField>
      <form.AppField name="telegramBound">
        {(f) => (
          <f.SelectControl
            label="Telegram 绑定"
            options={selectOptions({ true: "已绑定", false: "未绑定" }, "全部")}
          />
        )}
      </form.AppField>
      <form.Field name="reviewCityCode">
        {(f) => (
          <div>
            <CatalogCityField filter value={f.state.value} onChange={f.handleChange} />
            <span className="text-xs text-muted-foreground">审核员分城</span>
          </div>
        )}
      </form.Field>
      <div className="flex items-end gap-2">
        <Button type="submit">筛选</Button>
        <Button
          variant="ghost"
          type="button"
          onClick={() => {
            form.reset({ q: "", status: "", role: "", telegramBound: "", reviewCityCode: "" });
            onChange(userSearch.parse({}));
          }}
        >
          清空筛选
        </Button>
      </div>
    </form>
  );
}
