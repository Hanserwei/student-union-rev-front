import { Card, Col, Form, Row, Typography } from "antd";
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

function CitySelectorField({ form, kind, editing }: Props): ReactElement {
  return (
    <form.Field name="cityCode">
      {(f) => {
        const issue = errorText(f.state.meta.errors);
        return (
          <Form.Item
            className="mb-0!"
            validateStatus={issue ? "error" : ""}
            {...(issue ? { help: issue } : {})}
          >
            <CatalogCityField
              locked={editing}
              emptyLabel={kind === "entertainments" ? "请选择城市" : "全站"}
              value={f.state.value}
              onChange={f.handleChange}
            />
          </Form.Item>
        );
      }}
    </form.Field>
  );
}

/**
 * 公告与娱乐草稿采用“左侧主文案/元信息 + 右侧配图栏”双栏布局，
 * 避免 16:9 封面图与表单项混排造成列宽错位和大片留白。
 */
function EditorialDraftFields({
  form,
  kind,
  editing,
}: {
  form: DraftForm;
  kind: "announcements" | "entertainments";
  editing: boolean;
}): ReactElement {
  const isAnnouncement = kind === "announcements";
  return (
    <Row gutter={[20, 16]} align="top">
      <Col xs={24} lg={16}>
        <Row gutter={[12, 14]}>
          <Col xs={24}>
            <form.AppField name="title">{(f) => <f.TextControl label="标题" />}</form.AppField>
          </Col>
          <Col xs={24} sm={12} xl={isAnnouncement ? 7 : 8}>
            <CitySelectorField form={form} kind={kind} editing={editing} />
          </Col>
          <Col xs={24} sm={12} xl={isAnnouncement ? 7 : 8}>
            <form.AppField name="category">
              {(f) => (
                <f.SelectControl
                  label="分类"
                  options={selectOptions(
                    isAnnouncement ? announcementLabels : entertainmentLabels,
                    "请选择分类",
                  )}
                />
              )}
            </form.AppField>
          </Col>
          {isAnnouncement ? (
            <>
              <Col xs={24} sm={12} xl={6}>
                <form.AppField name="pinned">
                  {(f) => <f.ToggleControl fieldLabel="置顶设置" label="置顶公告" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12} xl={4}>
                <form.AppField name="pinOrder">
                  {(f) => <f.TextControl label="置顶顺序" type="number" />}
                </form.AppField>
              </Col>
            </>
          ) : (
            <Col xs={24} sm={12} xl={8}>
              <form.AppField name="featured">
                {(f) => <f.ToggleControl fieldLabel="精选设置" label="设为精选" />}
              </form.AppField>
            </Col>
          )}
          <Col xs={24}>
            <form.AppField name="summary">
              {(f) => <f.TextControl label="摘要" multiline />}
            </form.AppField>
          </Col>
          {isAnnouncement && (
            <>
              <Col xs={24} sm={10}>
                <form.AppField name="sourceName">
                  {(f) => <f.TextControl label="来源名称" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={14}>
                <form.AppField name="sourceAvatarUrl">
                  {(f) => <f.TextControl label="来源头像 HTTPS 地址" type="url" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12}>
                <form.AppField name="topics">
                  {(f) => <f.TextControl label="话题（每行一个）" multiline />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12}>
                <form.AppField name="referencedListingCodes">
                  {(f) => <f.TextControl label="关联档案编号（每行一个）" multiline />}
                </form.AppField>
              </Col>
            </>
          )}
        </Row>
      </Col>
      <Col xs={24} lg={8}>
        <div className="grid gap-4 border-t border-[var(--ant-color-border-secondary)] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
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
          {isAnnouncement && (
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
          )}
        </div>
      </Col>
    </Row>
  );
}

export function DraftFields({ form, kind, editing }: Props): ReactElement {
  return (
    <Card size="small" title="基础信息">
      {kind === "announcements" || kind === "entertainments" ? (
        <EditorialDraftFields form={form} kind={kind} editing={editing} />
      ) : (
        <Row gutter={[12, 14]}>
          {kind === "faqs" ? (
            <>
              <Col xs={24} lg={16}>
                <form.AppField name="question">
                  {(f) => <f.TextControl label="问题" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12} lg={8}>
                <CitySelectorField form={form} kind={kind} editing={editing} />
              </Col>
              <Col xs={24} sm={12} lg={12}>
                <form.AppField name="category">
                  {(f) => <f.TextControl label="分类（可选）" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12} lg={12}>
                <form.AppField name="sortOrder">
                  {(f) => <f.TextControl label="排序权重" type="number" />}
                </form.AppField>
              </Col>
              <Col xs={24}>
                <form.AppField name="keywords">
                  {(f) => <f.TextControl label="关键词（每行一个）" multiline />}
                </form.AppField>
              </Col>
            </>
          ) : (
            <>
              <Col xs={24} lg={16}>
                <form.AppField name="title">{(f) => <f.TextControl label="标题" />}</form.AppField>
              </Col>
              <Col xs={24} sm={12} lg={8}>
                <CitySelectorField form={form} kind={kind} editing={editing} />
              </Col>
              <Col xs={24} sm={12} lg={editing ? 8 : 7}>
                <form.AppField name="startsAt">
                  {(f) => <f.DateControl label="开始时间（UTC，含）" timeZone="UTC" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12} lg={editing ? 8 : 7}>
                <form.AppField name="endsAt">
                  {(f) => <f.DateControl label="结束时间（UTC，不含）" timeZone="UTC" />}
                </form.AppField>
              </Col>
              <Col xs={24} sm={12} lg={editing ? 8 : 4}>
                <form.AppField name="sortOrder">
                  {(f) => <f.TextControl label="排序权重" type="number" />}
                </form.AppField>
              </Col>
              {!editing && (
                <Col xs={24} sm={12} lg={6}>
                  <form.AppField name="enabled">
                    {(f) => <f.ToggleControl fieldLabel="启用状态" label="创建后启用" />}
                  </form.AppField>
                </Col>
              )}
              <Col xs={24}>
                <form.AppField name="summary">
                  {(f) => <f.TextControl label="摘要" multiline />}
                </form.AppField>
              </Col>
              <Col xs={24}>
                <Typography.Text type="secondary">
                  时间以 UTC 提交。通知从开始时刻生效，到结束时刻失效。结束时间留空可持续生效。
                </Typography.Text>
              </Col>
            </>
          )}
        </Row>
      )}
    </Card>
  );
}
