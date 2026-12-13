import { Alert } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { withEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { importDefaults } from "../schemas/import-form";
import { TRANSFER_MEDIA_POLICY_OPTIONS } from "../schemas/transfer";

export const TransferBundleFields = withEditorForm({
  defaultValues: importDefaults,
  props: { busy: false },
  render: ({ form, busy }): ReactElement => (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <form.Field name="cityCode">
        {(field) => (
          <CatalogCityField
            label="目标城市覆盖（可选）"
            emptyLabel="使用 manifest.json 中的 cityCode"
            value={field.state.value}
            onChange={field.handleChange}
            issue={errorText(field.state.meta.errors)}
            locked={busy}
          />
        )}
      </form.Field>
      <form.AppField name="fallbackDistrictCode">
        {(field) => (
          <field.TextControl
            label="兜底行政区编码（可选）"
            disabled={busy}
            placeholder="历史档案缺区时使用，如 unassigned"
          />
        )}
      </form.AppField>
      <form.AppField name="mediaPolicy">
        {(field) => (
          <field.SelectControl label="媒体入库策略" options={TRANSFER_MEDIA_POLICY_OPTIONS} />
        )}
      </form.AppField>
      <form.AppField name="autoCreateDictionaries">
        {(field) => (
          <field.ToggleControl fieldLabel="字典补全" label="自动创建缺失的行政区与标签字典" />
        )}
      </form.AppField>
      <form.Subscribe selector={(state) => state.values.mediaPolicy}>
        {(policy) =>
          policy === "ALL_PUBLIC" && (
            <Alert
              className="sm:col-span-2"
              type="warning"
              showIcon
              title="公开图库中的媒体可通过公开地址访问。正式导入前，请确认已获得公开授权。"
            />
          )
        }
      </form.Subscribe>
    </div>
  ),
});
