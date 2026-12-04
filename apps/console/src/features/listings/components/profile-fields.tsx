import { FieldError } from "@student-union/ui";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { errorText } from "../../../lib/forms/field-errors";
import { DistrictField } from "./district-field";
import type { ListingForm } from "./use-listing-form";

export function ProfileFields({
  form,
  editing,
}: {
  form: ListingForm;
  editing: boolean;
}): ReactElement {
  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
      <h2 className="col-span-full font-semibold">基础资料</h2>
      <form.Field name="cityCode">
        {(f) => (
          <div>
            <CatalogCityField
              locked={editing}
              value={f.state.value}
              onChange={(v) => {
                f.handleChange(v);
                form.setFieldValue("districtId", "");
              }}
            />
            <FieldError>{errorText(f.state.meta.errors)}</FieldError>
          </div>
        )}
      </form.Field>
      <form.Subscribe selector={(s) => s.values.cityCode}>
        {(city) => (
          <form.Field name="districtId">
            {(f) => (
              <div>
                <DistrictField cityCode={city} value={f.state.value} onChange={f.handleChange} />
                <FieldError>{errorText(f.state.meta.errors)}</FieldError>
              </div>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <form.AppField name="displayCode">
        {(f) => <f.TextControl label="档案编号" readOnly={editing} />}
      </form.AppField>
      {(
        [
          ["stageName", "花名"],
          ["landmark", "地标"],
          ["age", "年龄"],
          ["heightCm", "身高（厘米）"],
          ["weightDescription", "体重说明"],
          ["cupDescription", "罩杯说明"],
          ["publicVerifiedOn", "公开认证日期"],
          ["profileSummary", "档案简介"],
          ["serviceDescription", "服务说明"],
        ] as const
      ).map(([name, label]) => (
        <form.AppField key={name} name={`profile.${name}`}>
          {(f) =>
            name === "publicVerifiedOn" ? (
              <f.DateControl label={label} dateOnly timeZone="local" />
            ) : (
              <f.TextControl
                label={label}
                type={name === "age" || name === "heightCm" ? "number" : "text"}
                multiline={name === "profileSummary" || name === "serviceDescription"}
              />
            )
          }
        </form.AppField>
      ))}
      <form.AppField name="profile.verifiedBadge">
        {(f) => <f.ToggleControl label="展示认证徽标" />}
      </form.AppField>
    </section>
  );
}
