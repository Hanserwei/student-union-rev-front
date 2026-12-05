import { type components, isConflictError } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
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
      className="grid gap-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked && !publication.isPending && !form.state.isSubmitting && !uploads.isPending())
          void form.handleSubmit();
      }}
    >
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="col-span-full font-semibold">专区资料</h2>
        <form.Field name="cityCode">
          {(f) => (
            <div>
              <CatalogCityField
                value={f.state.value}
                locked={Boolean(detail)}
                onChange={(v) => {
                  f.handleChange(v);
                  form.setFieldValue("manualListings", []);
                }}
              />
              <FieldError>{errorText(f.state.meta.errors)}</FieldError>
            </div>
          )}
        </form.Field>
        {(
          [
            ["title", "专区名称"],
            ["slug", "专区路径"],
            ["sortOrder", "展示排序"],
            ["description", "专区简介"],
          ] as const
        ).map(([key, label]) => (
          <form.AppField key={key} name={key}>
            {(f) => (
              <f.TextControl
                label={label}
                type={key === "sortOrder" ? "number" : "text"}
                multiline={key === "description"}
              />
            )}
          </form.AppField>
        ))}
        <PublicMediaUploadContext value={{ begin: uploads.begin, disabled: writing || locked }}>
          <form.Field name="coverUrl">
            {(f) => (
              <PublicMediaInput
                label="封面链接"
                name={f.name}
                value={f.state.value}
                errors={f.state.meta.errors}
                usage="COLLECTION_COVER"
                mediaType="IMAGE"
                uploadLabel="上传封面"
                onBlur={f.handleBlur}
                onChange={f.handleChange}
              />
            )}
          </form.Field>
        </PublicMediaUploadContext>
        <form.AppField name="ruleMode">
          {(f) => <f.SelectControl label="选档方式" options={selectOptions(modeLabels)} />}
        </form.AppField>
      </section>
      <form.Subscribe selector={(s) => [s.values.ruleMode, s.values.cityCode] as const}>
        {([mode, city]) => (
          <>
            {mode !== "MANUAL" && (
              <section className="rounded-xl border border-border bg-card p-4">
                <form.Field name="tagIds">
                  {(f) => (
                    <>
                      <CatalogTags value={f.state.value} onChange={f.handleChange} />
                      <FieldError>{errorText(f.state.meta.errors)}</FieldError>
                    </>
                  )}
                </form.Field>
              </section>
            )}
            {mode !== "TAG_RULE" && (
              <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
                <h2 className="font-semibold">手工选档</h2>
                <form.Field name="manualListings">
                  {(f) => (
                    <>
                      <ManualSelection
                        key={city}
                        cityCode={city}
                        value={f.state.value}
                        onChange={f.handleChange}
                      />
                      <FieldError>{errorText(f.state.meta.errors)}</FieldError>
                    </>
                  )}
                </form.Field>
              </section>
            )}
          </>
        )}
      </form.Subscribe>
      <ProblemNotice error={error} {...(onRefresh && { onRetry: onRefresh })} />
      <form.Subscribe selector={(s) => s.isDirty}>
        {(dirty) => (
          <div className="flex gap-2">
            <Button type="submit" disabled={writing || locked || uploads.pending}>
              {detail ? "保存专区" : "创建专区"}
            </Button>
            {detail && (
              <Button
                type="button"
                variant="outline"
                disabled={writing || locked || dirty || uploads.pending}
                onClick={() => {
                  if (!form.state.isSubmitting && !uploads.isPending()) publication.mutate();
                }}
              >
                {detail.publishStatus === "PUBLISHED" ? "下架专区" : "发布专区"}
              </Button>
            )}
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
