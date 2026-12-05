import { Card, Col, Form, Row, Switch } from "antd";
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
    <Form.Item
      layout="vertical"
      label="认证徽标"
      className="mb-0!"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
    >
      <div className="flex h-8 items-center justify-between gap-3 rounded-md border border-[var(--ant-color-border)] px-3">
        <label htmlFor={id} className="cursor-pointer text-sm">
          展示认证徽标
        </label>
        <Switch
          id={id}
          checked={checked}
          onChange={(next) => {
            onChange(next);
            onBlur();
          }}
          aria-invalid={Boolean(issue)}
          {...(issue ? { "aria-describedby": `${id}-error` } : {})}
        />
      </div>
    </Form.Item>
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
    <Card size="small" title="基础资料">
      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} lg={8}>
          <form.Field name="cityCode">
            {(field) => {
              const issue = errorText(field.state.meta.errors);
              return (
                <Form.Item
                  className="mb-0!"
                  validateStatus={issue ? "error" : ""}
                  {...(issue ? { help: issue } : {})}
                >
                  <CatalogCityField
                    locked={editing}
                    value={field.state.value}
                    onChange={(v) => {
                      field.handleChange(v);
                      form.setFieldValue("districtId", "");
                    }}
                  />
                </Form.Item>
              );
            }}
          </form.Field>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <form.Subscribe selector={(s) => s.values.cityCode}>
            {(city) => (
              <form.Field name="districtId">
                {(field) => {
                  const issue = errorText(field.state.meta.errors);
                  return (
                    <Form.Item
                      className="mb-0!"
                      validateStatus={issue ? "error" : ""}
                      {...(issue ? { help: issue } : {})}
                    >
                      <DistrictField
                        cityCode={city}
                        value={field.state.value}
                        onChange={field.handleChange}
                      />
                    </Form.Item>
                  );
                }}
              </form.Field>
            )}
          </form.Subscribe>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <form.AppField name="displayCode">
            {(field) => <field.TextControl label="档案编号" readOnly={editing} />}
          </form.AppField>
        </Col>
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
          <Col key={name} xs={24} sm={12} lg={8}>
            <form.AppField name={`profile.${name}`}>
              {(field) =>
                name === "publicVerifiedOn" ? (
                  <field.DateControl label={label} dateOnly timeZone="local" />
                ) : (
                  <field.TextControl
                    label={label}
                    type={name === "age" || name === "heightCm" ? "number" : "text"}
                  />
                )
              }
            </form.AppField>
          </Col>
        ))}
        <Col xs={24} sm={12} lg={8}>
          <form.Field name="profile.verifiedBadge">
            {(field) => (
              <VerifiedBadgeControl
                checked={field.state.value}
                errors={field.state.meta.errors}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        </Col>
        <Col xs={24} sm={12}>
          <form.AppField name="profile.profileSummary">
            {(field) => <field.TextControl label="档案简介" multiline />}
          </form.AppField>
        </Col>
        <Col xs={24} sm={12}>
          <form.AppField name="profile.serviceDescription">
            {(field) => <field.TextControl label="服务说明" multiline />}
          </form.AppField>
        </Col>
      </Row>
    </Card>
  );
}
