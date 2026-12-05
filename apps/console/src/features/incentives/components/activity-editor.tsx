import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Button, Card, Skeleton, Typography } from "antd";
import { lazy, type ReactElement, Suspense, useId, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { utcValue } from "../../../lib/utc-input";
import { type Activity, saveActivity } from "../api/config";
import { type ActivityForm, activitySchema } from "../schemas/config";

const CommonMarkEditor = lazy(async () => ({
  default: (await import("../../../lib/commonmark-editor")).CommonMarkEditor,
}));

interface Props {
  existing?: { id: string; row: Activity };
  onSaved: () => Promise<void>;
  onRefresh?: () => Promise<void>;
}

export function ActivityEditor({ existing, onSaved, onRefresh }: Props): ReactElement {
  const uploads = usePublicMediaUploads();
  // 在编辑器首次打开时冻结资料及版本，后台重取不能默许覆盖其他管理员的新版本。
  const [snapshot] = useState(existing);
  const row = snapshot?.row;
  const editorId = useId();
  const { submit, error } = useEditorSave<ActivityForm>(async (value) => {
    await saveActivity(value, snapshot && { id: snapshot.id, version: snapshot.row.version });
    await onSaved();
  });
  const form = useEditorForm({
    defaultValues: {
      title: row?.title ?? "",
      summary: row?.summary ?? "",
      body: row?.body ?? "",
      coverUrl: row?.coverUrl ?? "",
      sortOrder: String(row?.sortOrder ?? 0),
      startsAt: utcValue(row?.startsAt),
      endsAt: utcValue(row?.endsAt),
    },
    validators: { onSubmit: activitySchema },
    onSubmit: submit,
  });
  const stale = isConflictError(error);
  const submitting = useStore(form.store, (s) => s.isSubmitting);

  return (
    <form
      noValidate
      className="grid min-w-0 gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!stale && !form.state.isSubmitting && !uploads.isPending()) void form.handleSubmit();
      }}
    >
      {row && (
        <Typography.Text type="secondary" className="tabular-nums">
          版本 {row.version}
        </Typography.Text>
      )}
      <Card size="small">
        <div className="grid gap-3 md:grid-cols-2">
          <form.AppField name="title">{(f) => <f.TextControl label="活动标题" />}</form.AppField>
          <form.AppField name="sortOrder">{(f) => <f.TextControl label="排序" />}</form.AppField>
          <form.AppField name="summary">
            {(f) => <f.TextControl label="活动摘要" multiline />}
          </form.AppField>
          <PublicMediaUploadContext value={{ begin: uploads.begin, disabled: submitting || stale }}>
            <form.Field name="coverUrl">
              {(f) => (
                <PublicMediaInput
                  label="封面链接（可选）"
                  name={f.name}
                  value={f.state.value}
                  errors={f.state.meta.errors}
                  usage="ACTIVITY_COVER"
                  mediaType="IMAGE"
                  uploadLabel="上传封面"
                  onBlur={f.handleBlur}
                  onChange={f.handleChange}
                />
              )}
            </form.Field>
          </PublicMediaUploadContext>
          <form.AppField name="startsAt">
            {(f) => <f.DateControl label="开始时间（UTC，含）" timeZone="UTC" />}
          </form.AppField>
          <form.AppField name="endsAt">
            {(f) => <f.DateControl label="结束时间（UTC，不含）" timeZone="UTC" />}
          </form.AppField>
        </div>
      </Card>
      <form.Field name="body">
        {(f) => (
          <Suspense
            fallback={
              <Card size="small">
                <Skeleton active paragraph={{ rows: 6 }} />
              </Card>
            }
          >
            <CommonMarkEditor
              id={editorId}
              label="活动正文"
              value={f.state.value}
              onChange={f.handleChange}
              onBlur={f.handleBlur}
              error={errorText(f.state.meta.errors)}
            />
          </Suspense>
        )}
      </form.Field>
      <ProblemNotice error={error} onRetry={stale ? onRefresh : undefined} />
      <div>
        <Button
          type="primary"
          htmlType="submit"
          autoInsertSpace={false}
          {...(submitting ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
          disabled={submitting || stale || uploads.pending}
        >
          {submitting ? "保存中…" : row ? "保存活动" : "创建活动"}
        </Button>
      </div>
    </form>
  );
}
