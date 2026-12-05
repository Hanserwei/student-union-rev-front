import { Button, Card } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { announcementLabels, type ContentKind, entertainmentLabels } from "../schemas/kinds";
import { type ContentSearch, contentSearch, scope as noticeScope } from "../schemas/search";

const scopeLabels = { ALL: "全部范围", GLOBAL: "全站通知", CITY: "城市通知" };
const yesNo = selectOptions({ true: "是", false: "否" }, "全部");

interface Props {
  kind: ContentKind;
  search: ContentSearch;
  onSearch: (search: ContentSearch) => void;
}

export function ContentFilters({ kind, search, onSearch }: Props): ReactElement {
  const form = useEditorForm({
    defaultValues: search,
    onSubmit: ({ value }) => onSearch({ ...value, page: 0 }),
  });
  return (
    <Card size="small">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        {kind === "notices" && (
          <form.Field name="scope">
            {(field) => (
              <CatalogSelect
                label="通知范围"
                options={selectOptions(scopeLabels)}
                value={field.state.value}
                onChange={(value) => {
                  const scope = noticeScope.parse(value);
                  field.handleChange(scope);
                  if (scope === "GLOBAL") form.setFieldValue("cityCode", "");
                }}
              />
            )}
          </form.Field>
        )}
        <form.Subscribe selector={(s) => s.values.scope}>
          {(scope) => (
            <form.Field name="cityCode">
              {(f) => (
                <CatalogCityField
                  filter
                  locked={kind === "notices" && scope === "GLOBAL"}
                  emptyLabel="全站"
                  value={f.state.value}
                  onChange={f.handleChange}
                />
              )}
            </form.Field>
          )}
        </form.Subscribe>
        {kind !== "notices" && (
          <>
            <form.AppField name="category">
              {(f) =>
                kind === "faqs" ? (
                  <f.TextControl label="分类" />
                ) : (
                  <f.SelectControl
                    label="分类"
                    options={selectOptions(
                      kind === "announcements" ? announcementLabels : entertainmentLabels,
                      "全部分类",
                    )}
                  />
                )
              }
            </form.AppField>
            <form.AppField name="publishStatus">
              {(f) => (
                <f.SelectControl
                  label="发布状态"
                  options={selectOptions(publishLabels, "全部状态")}
                />
              )}
            </form.AppField>
            <form.AppField name="q">{(f) => <f.TextControl label="关键词" />}</form.AppField>
          </>
        )}
        {(kind === "notices"
          ? ([
              ["enabled", "已启用"],
              ["activeNow", "当前生效"],
            ] as const)
          : kind === "announcements"
            ? ([["pinned", "已置顶"]] as const)
            : kind === "entertainments"
              ? ([["featured", "精选"]] as const)
              : []
        ).map(([name, label]) => (
          <form.AppField key={name} name={name}>
            {(f) => <f.SelectControl label={label} options={yesNo} />}
          </form.AppField>
        ))}
        <Button htmlType="submit" autoInsertSpace={false}>
          筛选
        </Button>
        <Button
          type="text"
          htmlType="button"
          autoInsertSpace={false}
          onClick={() => {
            const empty = contentSearch.parse({});
            form.reset(empty);
            onSearch(empty);
          }}
        >
          清空筛选
        </Button>
      </form>
    </Card>
  );
}
