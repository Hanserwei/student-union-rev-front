import { FieldError } from "@student-union/ui";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { selectOptions } from "../../../lib/catalog-select";
import { errorText } from "../../../lib/forms/field-errors";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import { announcementLabels, type ContentKind, entertainmentLabels } from "../schemas/kinds";
import type { DraftForm } from "./use-draft-form";

interface Props {
  form: DraftForm;
  kind: ContentKind;
  editing: boolean;
}
export function DraftFields({ form, kind, editing }: Props): ReactElement {
  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
      <form.Field name="cityCode">
        {(f) => (
          <div>
            <CatalogCityField
              locked={editing}
              emptyLabel={kind === "entertainments" ? "请选择城市" : "全站"}
              value={f.state.value}
              onChange={f.handleChange}
            />
            <FieldError>{errorText(f.state.meta.errors)}</FieldError>
          </div>
        )}
      </form.Field>
      {kind === "faqs" ? (
        <>
          <form.AppField name="question">{(f) => <f.TextControl label="问题" />}</form.AppField>
          <form.AppField name="category">
            {(f) => <f.TextControl label="分类（可选）" />}
          </form.AppField>
          <form.AppField name="keywords">
            {(f) => <f.TextControl label="关键词（每行一个）" multiline />}
          </form.AppField>
        </>
      ) : (
        <>
          <form.AppField name="title">{(f) => <f.TextControl label="标题" />}</form.AppField>
          <form.AppField name="summary">
            {(f) => <f.TextControl label="摘要" multiline />}
          </form.AppField>
        </>
      )}
      {(kind === "announcements" || kind === "entertainments") && (
        <>
          <form.AppField name="category">
            {(f) => (
              <f.SelectControl
                label="分类"
                options={selectOptions(
                  kind === "announcements" ? announcementLabels : entertainmentLabels,
                  "请选择分类",
                )}
              />
            )}
          </form.AppField>
          <form.Field name="coverUrl">
            {(f) => (
              <PublicMediaInput
                label="封面地址"
                name={f.name}
                value={f.state.value}
                errors={f.state.meta.errors}
                usage="CONTENT_COVER"
                mediaType="IMAGE"
                uploadLabel="上传封面"
                onBlur={f.handleBlur}
                onChange={f.handleChange}
              />
            )}
          </form.Field>
        </>
      )}
      {kind === "announcements" && (
        <>
          <form.AppField name="sourceName">
            {(f) => <f.TextControl label="来源名称" />}
          </form.AppField>
          <form.AppField name="sourceAvatarUrl">
            {(f) => <f.TextControl label="来源头像 HTTPS 地址" type="url" />}
          </form.AppField>
          <form.Field name="thumbnailUrl">
            {(f) => (
              <PublicMediaInput
                label="缩略图地址"
                name={f.name}
                value={f.state.value}
                errors={f.state.meta.errors}
                usage="CONTENT_COVER"
                mediaType="IMAGE"
                uploadLabel="上传缩略图"
                onBlur={f.handleBlur}
                onChange={f.handleChange}
              />
            )}
          </form.Field>
          <form.AppField name="topics">
            {(f) => <f.TextControl label="话题（每行一个）" multiline />}
          </form.AppField>
          <form.AppField name="referencedListingCodes">
            {(f) => <f.TextControl label="关联档案编号（每行一个）" multiline />}
          </form.AppField>
          <form.AppField name="pinOrder">
            {(f) => <f.TextControl label="置顶顺序" type="number" />}
          </form.AppField>
          <form.AppField name="pinned">{(f) => <f.ToggleControl label="置顶公告" />}</form.AppField>
        </>
      )}
      {kind === "entertainments" && (
        <form.AppField name="featured">{(f) => <f.ToggleControl label="设为精选" />}</form.AppField>
      )}
      {(kind === "faqs" || kind === "notices") && (
        <form.AppField name="sortOrder">
          {(f) => <f.TextControl label="排序权重" type="number" />}
        </form.AppField>
      )}
      {kind === "notices" && (
        <>
          <form.AppField name="startsAt">
            {(f) => <f.DateControl label="开始时间（UTC，含）" timeZone="UTC" />}
          </form.AppField>
          <form.AppField name="endsAt">
            {(f) => <f.DateControl label="结束时间（UTC，不含）" timeZone="UTC" />}
          </form.AppField>
          {!editing && (
            <form.AppField name="enabled">
              {(f) => <f.ToggleControl label="创建后启用" />}
            </form.AppField>
          )}
          <p className="col-span-full text-sm text-muted-foreground">
            时间以 UTC 提交。通知从开始时刻生效，到结束时刻失效。结束时间留空可持续生效。
          </p>
        </>
      )}
    </section>
  );
}
