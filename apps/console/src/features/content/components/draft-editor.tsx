import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Button, Card, Skeleton, Space, Tag, Typography } from "antd";
import { lazy, type ReactElement, Suspense, useId, useState } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { ProblemNotice } from "../../../lib/problem-notice";
import { saveDraft } from "../api/save-draft";
import { type ContentDetail, draftDefaults } from "../schemas/draft-defaults";
import { type ContentKind, contentLabels } from "../schemas/kinds";
import { DraftFields } from "./draft-fields";
import { LinkedFields } from "./linked-fields";
import { MediaFields } from "./media-fields";
import { useDraftForm } from "./use-draft-form";

// 列表与会员治理也会加载 CMS 路由定义，编辑器与 Markdown 解析器在打开正文时才下载。
const CommonMarkEditor = lazy(async () => ({
  default: (await import("../../../lib/commonmark-editor")).CommonMarkEditor,
}));

interface Props {
  kind: ContentKind;
  existing?: { id: string; detail: ContentDetail };
  onRefresh?: () => void;
  onSaved: () => Promise<void>;
}

export function DraftEditor({ kind, existing, onRefresh, onSaved }: Props): ReactElement {
  const editorId = useId();
  // 编辑期间保留打开时的版本与草稿，仅在用户确认重新加载后接受服务端新版。
  const [snapshot] = useState(() => ({
    initial: draftDefaults(existing?.detail),
    revision: existing && { id: existing.id, version: existing.detail.version },
  }));
  const { form, error } = useDraftForm(kind, snapshot.initial, async (values) => {
    await saveDraft(kind, values, snapshot.revision);
    await onSaved();
  });
  const uploads = usePublicMediaUploads();
  const submitting = useStore(form.store, (s) => s.isSubmitting);
  const blocked = Boolean(existing) && isConflictError(error);
  const bodyName = kind === "faqs" ? "answer" : kind === "notices" ? "content" : "body";

  return (
    <PublicMediaUploadContext value={{ begin: uploads.begin, disabled: submitting }}>
      <form
        className="grid min-w-0 gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!blocked && !uploads.isPending() && !form.state.isSubmitting) {
            void form.handleSubmit();
          }
        }}
      >
        {snapshot.revision && (
          <Space size="small" wrap>
            <Tag variant="filled">{snapshot.initial.cityCode || "全站"}</Tag>
            <Tag variant="filled" color="processing" className="tabular-nums">
              版本 {snapshot.revision.version}
            </Tag>
          </Space>
        )}
        <DraftFields form={form} kind={kind} editing={Boolean(existing)} />
        <form.Field name={bodyName}>
          {(field) => (
            <Suspense
              fallback={
                <Card size="small">
                  <Skeleton active paragraph={{ rows: 6 }} />
                </Card>
              }
            >
              <CommonMarkEditor
                id={editorId}
                label={kind === "faqs" ? "答案" : "正文"}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
                error={errorText(field.state.meta.errors)}
              />
            </Suspense>
          )}
        </form.Field>
        {kind !== "faqs" && (
          <LinkedFields form={form} name={kind === "notices" ? "links" : "externalLinks"} />
        )}
        {kind === "entertainments" && <MediaFields form={form} />}
        {existing && (
          <Typography.Text type="secondary">
            {kind === "notices"
              ? "保存修订会暂停通知，可在列表重新启用。"
              : "保存修订会回到草稿状态，可在列表重新发布。"}
          </Typography.Text>
        )}
        <ProblemNotice error={error} onRetry={blocked ? onRefresh : undefined} />
        <Button
          className="justify-self-start"
          type="primary"
          htmlType="submit"
          autoInsertSpace={false}
          {...(submitting ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
          disabled={submitting || blocked || uploads.pending}
        >
          {submitting ? "保存中…" : `${existing ? "保存" : "创建"}${contentLabels[kind]}`}
        </Button>
      </form>
    </PublicMediaUploadContext>
  );
}
