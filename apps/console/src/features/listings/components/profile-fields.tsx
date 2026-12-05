import { FieldError, Label, Switch } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { errorText } from "../../../lib/forms/field-errors";
import { DistrictField } from "./district-field";
import type { ListingForm } from "./use-listing-form";

function VerifiedBadgeControl({
  checked,
  errors,
  onBlur,
  onChange,
}: {
  checked: boolean;
  errors: readonly unknown[];
  onBlur: () => void;
  onChange: (checked: boolean) => void;
}): ReactElement {
  const id = useId();
  const issue = errorText(errors);
  return (
    <div className="grid content-start gap-1">
      <span className="text-sm font-medium text-foreground">认证徽标</span>
      <div className="flex h-11 items-center justify-between gap-3 rounded-lg border border-input bg-card px-3 shadow-xs md:h-(--control-height)">
        <Label htmlFor={id} className="cursor-pointer text-sm">
          展示认证徽标
        </Label>
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onChange}
          onBlur={onBlur}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${id}-error` : undefined}
        />
      </div>
      <FieldError id={`${id}-error`}>{issue}</FieldError>
    </div>
  );
}

export function ProfileFields({
  form,
  editing,
}: {
  form: ListingForm;
  editing: boolean;
}): ReactElement {
  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-3">
      <h2 className="col-span-full text-base font-semibold tracking-tight">基础资料</h2>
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
              />
            )
          }
        </form.AppField>
      ))}
      <form.Field name="profile.verifiedBadge">
        {(f) => (
          <VerifiedBadgeControl
            checked={f.state.value}
            errors={f.state.meta.errors}
            onBlur={f.handleBlur}
            onChange={f.handleChange}
          />
        )}
      </form.Field>
      <div className="col-span-full grid gap-3 sm:grid-cols-2">
        <form.AppField name="profile.profileSummary">
          {(f) => <f.TextControl label="档案简介" multiline />}
        </form.AppField>
        <form.AppField name="profile.serviceDescription">
          {(f) => <f.TextControl label="服务说明" multiline />}
        </form.AppField>
      </div>
    </section>
  );
}
