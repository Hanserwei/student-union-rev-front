import { type components, isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Button, Card, Col, Form, Row, Space } from "antd";
import { type ReactElement, useState } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { selectOptions } from "../../../lib/catalog-select";
import { CatalogTags } from "../../../lib/catalog-tags";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { publishCollection, saveCollection } from "../api/collections";
import {
  type CollectionValues,
  collectionDefaults,
  collectionPayload,
  collectionSchema,
  modeLabels,
} from "../schemas/collection-form";
import { ManualSelection } from "./manual-selection";

type Detail = components["schemas"]["AdminCollectionDetail"];

interface EditorProps {
  cityCode: string;
  detail?: Detail;
  onSaved: (result: Detail) => Promise<void>;
  onRefresh?: () => void;
}

export function CollectionEditor({
  cityCode,
  detail,
  onSaved,
  onRefresh,
}: EditorProps): ReactElement {
  const uploads = usePublicMediaUploads();
  // 固定用户所见资料的版本；发生冲突时仅在显式刷新后替换草稿。
  const [snapshot] = useState(() => ({
    initial: collectionDefaults(cityCode, detail),
    existing: detail?.id ? { id: detail.id, version: detail.version } : undefined,
  }));
  const save = useEditorSave(async (v: CollectionValues) =>
    onSaved(await saveCollection(collectionPayload(v), snapshot.existing)),
  );
  const publication = useMutation({
    mutationFn: async () => {
      if (!snapshot.existing) return;
      const d = await publishCollection(
        snapshot.existing.id,
        { cityCode: snapshot.initial.cityCode, expectedVersion: snapshot.existing.version },
        detail?.publishStatus !== "PUBLISHED",
      );
      await onSaved(d);
    },
  });
  const form = useEditorForm({
    defaultValues: snapshot.initial,
    validators: { onSubmit: collectionSchema },
    onSubmit: save.submit,
  });
  const error = save.error ?? publication.error;
  const locked = Boolean(detail && isConflictError(error));
  const submitting = useStore(form.store, (s) => s.isSubmitting);
  const writing = submitting || publication.isPending;

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!locked && !publication.isPending && !form.state.isSubmitting && !uploads.isPending()) {
          void form.handleSubmit();
        }
      }}
    >
      <Card size="small" title="专区资料">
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
                      value={field.state.value}
                      locked={Boolean(detail)}
                      onChange={(v) => {
                        field.handleChange(v);
                        form.setFieldValue("manualListings", []);
                      }}
                    />
                  </Form.Item>
                );
              }}
            </form.Field>
          </Col>
          {(
            [
              ["title", "专区名称"],
              ["slug", "专区路径"],
              ["sortOrder", "展示排序"],
            ] as const
          ).map(([key, label]) => (
            <Col xs={24} sm={12} lg={8} key={key}>
              <form.AppField name={key}>
                {(field) => (
                  <field.TextControl label={label} type={key === "sortOrder" ? "number" : "text"} />
                )}
              </form.AppField>
            </Col>
          ))}
          <Col xs={24} sm={12} lg={8}>
            <form.AppField name="ruleMode">
              {(field) => (
                <field.SelectControl label="选档方式" options={selectOptions(modeLabels)} />
              )}
            </form.AppField>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <PublicMediaUploadContext value={{ begin: uploads.begin, disabled: writing || locked }}>
              <form.Field name="coverUrl">
                {(field) => (
                  <PublicMediaInput
                    label="封面链接"
                    name={field.name}
                    value={field.state.value}
                    errors={field.state.meta.errors}
                    usage="COLLECTION_COVER"
                    mediaType="IMAGE"
                    uploadLabel="上传封面"
                    onBlur={field.handleBlur}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
            </PublicMediaUploadContext>
          </Col>
          <Col xs={24}>
            <form.AppField name="description">
              {(field) => <field.TextControl label="专区简介" multiline />}
            </form.AppField>
          </Col>
        </Row>
      </Card>
      <form.Subscribe selector={(s) => [s.values.ruleMode, s.values.cityCode] as const}>
        {([mode, city]) => (
          <>
            {mode !== "MANUAL" && (
              <Card size="small">
                <form.Field name="tagIds">
                  {(field) => {
                    const issue = errorText(field.state.meta.errors);
                    return (
                      <Form.Item
                        className="mb-0!"
                        validateStatus={issue ? "error" : ""}
                        {...(issue ? { help: issue } : {})}
                      >
                        <CatalogTags value={field.state.value} onChange={field.handleChange} />
                      </Form.Item>
                    );
                  }}
                </form.Field>
              </Card>
            )}
            {mode !== "TAG_RULE" && (
              <Card size="small" title="手工选档">
                <form.Field name="manualListings">
                  {(field) => {
                    const issue = errorText(field.state.meta.errors);
                    return (
                      <Form.Item
                        className="mb-0!"
                        validateStatus={issue ? "error" : ""}
                        {...(issue ? { help: issue } : {})}
                      >
                        <ManualSelection
                          key={city}
                          cityCode={city}
                          value={field.state.value}
                          onChange={field.handleChange}
                        />
                      </Form.Item>
                    );
                  }}
                </form.Field>
              </Card>
            )}
          </>
        )}
      </form.Subscribe>
      <ProblemNotice error={error} {...(onRefresh && { onRetry: onRefresh })} />
      <form.Subscribe selector={(s) => s.isDirty}>
        {(dirty) => (
          <Space size="small">
            <Button
              type="primary"
              htmlType="submit"
              autoInsertSpace={false}
              disabled={writing || locked || uploads.pending}
            >
              {detail ? "保存专区" : "创建专区"}
            </Button>
            {detail && (
              <Button
                htmlType="button"
                autoInsertSpace={false}
                disabled={writing || locked || dirty || uploads.pending}
                onClick={() => {
                  if (!form.state.isSubmitting && !uploads.isPending()) publication.mutate();
                }}
              >
                {detail.publishStatus === "PUBLISHED" ? "下架专区" : "发布专区"}
              </Button>
            )}
          </Space>
        )}
      </form.Subscribe>
    </form>
  );
}
