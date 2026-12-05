import { getRouteApi } from "@tanstack/react-router";
import { Button } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { useEditorForm } from "../../../lib/forms/editor-form";
import {
  accessActions,
  jobStates,
  mediaFilterBound,
  mediaFilterSchema,
  mediaFilterValues,
  mediaSearch,
} from "../schemas/search";

const route = getRouteApi("/admin/ops/media");

export function MediaFilters(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const audit = search.tab === "audit";
  const form = useEditorForm({
    defaultValues: mediaFilterValues(search),
    validators: { onSubmit: mediaFilterSchema },
    onSubmit: ({ value }) => {
      void navigate({
        search: mediaSearch.parse({
          ...value,
          page: 0,
          size: search.size,
          tab: search.tab,
          from: mediaFilterBound(value.from, search.from),
          to: mediaFilterBound(value.to, search.to),
        }),
      });
    },
  });

  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="筛选凭证记录"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="cityCode">
        {(f) => <CatalogCityField filter value={f.state.value} onChange={f.handleChange} />}
      </form.Field>
      <form.AppField name="assetId">{(f) => <f.TextControl label="资产 ID" />}</form.AppField>
      {audit ? (
        <>
          <form.AppField name="reportId">{(f) => <f.TextControl label="报告 ID" />}</form.AppField>
          <form.AppField name="actorUserId">
            {(f) => <f.TextControl label="操作者 ID" />}
          </form.AppField>
          <form.AppField name="action">
            {(f) => (
              <f.SelectControl
                label="访问动作"
                options={[
                  { value: "", label: "全部动作" },
                  ...accessActions.map((value) => ({ value, label: value })),
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="granted">
            {(f) => (
              <f.SelectControl
                label="访问结果"
                options={[
                  { value: "", label: "全部结果" },
                  { value: "true", label: "允许" },
                  { value: "false", label: "拒绝" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="from">
            {(f) => <f.DateControl label="开始时间（UTC，含）" timeZone="UTC" />}
          </form.AppField>
          <form.AppField name="to">
            {(f) => <f.DateControl label="结束时间（UTC，不含）" timeZone="UTC" />}
          </form.AppField>
        </>
      ) : (
        <form.AppField name="status">
          {(f) => (
            <f.SelectControl
              label="任务状态"
              options={[
                { value: "", label: "全部状态" },
                ...jobStates.map((value) => ({ value, label: value })),
              ]}
            />
          )}
        </form.AppField>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="text"
          htmlType="button"
          autoInsertSpace={false}
          onClick={() => {
            form.reset(mediaFilterValues({}));
            void navigate({ search: { tab: search.tab } });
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
