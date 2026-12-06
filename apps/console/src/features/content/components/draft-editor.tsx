import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Alert, App, Button, Card, Skeleton, Space, Tag, Tooltip, Typography } from "antd";
import { lazy, type ReactElement, Suspense, useId, useState } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { actionLabel, type ContentAction, deleteContent } from "../api/publication";
import { detailToRow } from "../api/queries";
import { saveDraft } from "../api/save-draft";
import { type ContentDetail, draftDefaults } from "../schemas/draft-defaults";
import { type ContentKind, contentLabels } from "../schemas/kinds";
import { ContentActionDialog } from "./content-action-dialog";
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
  existing?: {
    id: string;
    detail: ContentDetail;
    onRefresh: () => Promise<void>;
    onStatusChanged: () => Promise<void>;
    onDeleted: (id: string) => Promise<void>;
  };
  onSaved: () => Promise<void>;
}

export function DraftEditor({ kind, existing, onSaved }: Props): ReactElement {
  const editorId = useId();
  const { message } = App.useApp();
  const [quickAction, setQuickAction] = useState<ContentAction | null>(null);
  // 编辑期间保留打开时的版本与草稿，仅在用户确认重新加载后接受服务端新版。
  const [snapshot] = useState(() => ({
    initial: draftDefaults(existing?.detail),
    revision: existing && { id: existing.id, version: existing.detail.version },
    row: existing ? detailToRow(existing.id, existing.detail) : null,
  }));
  const { form, error } = useDraftForm(kind, snapshot.initial, async (values) => {
    await saveDraft(kind, values, snapshot.revision);
    await onSaved();
  });
  const uploads = usePublicMediaUploads();
  const submitting = useStore(form.store, (s) => s.isSubmitting);
  const blocked = Boolean(existing) && isConflictError(error);
  const bodyName = kind === "faqs" ? "answer" : kind === "notices" ? "content" : "body";
  const label = contentLabels[kind];
  const row = snapshot.row;
  const deleteBlocked = row ? (kind === "notices" ? row.enabled : row.published) : false;
  const deleteDisabledReason = deleteBlocked
    ? kind === "notices"
      ? "请先停用后再删除"
      : "请先下架后再删除"
    : undefined;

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
              : "保存修订会回到草稿状态，可直接在此页或列表重新发布。"}
          </Typography.Text>
        )}
        <ProblemNotice error={error} onRetry={blocked ? existing?.onRefresh : undefined} />
        <form.Subscribe selector={(s) => !s.isDefaultValue}>
          {(dirty) => {
            const actionDisabled = submitting || blocked || uploads.pending || dirty;
            const wrapDirtyTip = (btn: ReactElement): ReactElement =>
              dirty ? (
                <Tooltip title="请先保存当前修改后再执行状态操作">
                  <span className="inline-block">{btn}</span>
                </Tooltip>
              ) : (
                btn
              );
            return (
              <Space size="small" wrap>
                <Button
                  type="primary"
                  htmlType="submit"
                  autoInsertSpace={false}
                  {...(submitting ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
                  disabled={submitting || blocked || uploads.pending}
                >
                  {submitting ? "保存中…" : `${existing ? "保存" : "创建"}${label}`}
                </Button>
                {row &&
                  kind !== "notices" &&
                  wrapDirtyTip(
                    <Button
                      htmlType="button"
                      autoInsertSpace={false}
                      danger={row.published}
                      disabled={actionDisabled}
                      onClick={() => setQuickAction(row.published ? "unpublish" : "publish")}
                    >
                      {row.published ? "下架" : "发布"}
                    </Button>,
                  )}
                {row &&
                  kind === "entertainments" &&
                  wrapDirtyTip(
                    <Button
                      htmlType="button"
                      autoInsertSpace={false}
                      disabled={actionDisabled}
                      onClick={() => setQuickAction("feature")}
                    >
                      {row.featured ? "取消精选" : "设为精选"}
                    </Button>,
                  )}
              </Space>
            );
          }}
        </form.Subscribe>
      </form>
      {existing && row && (
        <Card size="small" title="危险操作">
          <div className="grid gap-3">
            <Alert
              type="warning"
              showIcon
              title={
                kind === "notices"
                  ? "删除通知条不可恢复，启用中的通知条须先停用后才可删除。"
                  : `删除${label}不可恢复，已发布的${label}须先下架后才可删除。`
              }
            />
            <div>
              <ReasonDialog
                title={`删除${label}`}
                danger
                description={`即将永久删除${label}「${row.title}」，删除后不可恢复。`}
                disabled={submitting || blocked || deleteBlocked}
                {...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {})}
                onRefresh={existing.onRefresh}
                onConfirm={async (reason) => {
                  await deleteContent(kind, existing.id, row.version, reason);
                  message.success(`已删除${label}`);
                  await existing.onDeleted(existing.id);
                }}
              />
            </div>
          </div>
        </Card>
      )}
      {quickAction && row && existing && (
        <ContentActionDialog
          kind={kind}
          row={row}
          action={quickAction}
          onClose={() => setQuickAction(null)}
          onRefresh={async () => {
            await existing.onRefresh();
            setQuickAction(null);
          }}
          onSaved={async () => {
            message.success(`已${actionLabel(quickAction, row)}`);
            await existing.onStatusChanged();
          }}
        />
      )}
    </PublicMediaUploadContext>
  );
}
