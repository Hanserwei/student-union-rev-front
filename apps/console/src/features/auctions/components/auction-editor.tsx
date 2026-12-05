import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Button, Card } from "antd";
import type { ReactElement } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import {
  PublicMediaUploadContext,
  usePublicMediaUploads,
} from "../../../lib/forms/public-media-upload-context";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { AuctionDetail } from "../api/queries";
import { type EditorValues, editorDefaults, editorSchema } from "../schemas/editor";

interface Props {
  detail?: AuctionDetail;
  onSave: (values: EditorValues) => Promise<void>;
  onClose?: () => void;
  onRefresh?: () => void;
}
const ruleNumbers = [
  ["startingPrice", "起拍积分"],
  ["minBidIncrement", "最小加价积分"],
  ["antiSnipingWindowSeconds", "防狙击窗口（秒）"],
  ["extensionStepSeconds", "单次延时（秒）"],
  ["maxTotalExtensionSeconds", "累计延时上限（秒）"],
] as const;

export function AuctionEditor({ detail, onSave, onClose, onRefresh }: Props): ReactElement {
  const uploads = usePublicMediaUploads();
  const { error, submit } = useEditorSave(onSave, (path) => path.replace(/^rules\./, ""));
  const form = useEditorForm({
    defaultValues: editorDefaults(detail),
    validators: { onSubmit: editorSchema },
    onSubmit: submit,
  });
  const locked = Boolean(detail && isConflictError(error));
  const submitting = useStore(form.store, (s) => s.isSubmitting);

  return (
    <Card size="small">
      <form
        className="grid gap-4 tabular-nums"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!locked && !form.state.isSubmitting && !uploads.isPending()) void form.handleSubmit();
        }}
      >
        <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0 md:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold">场次资料</legend>
          <form.AppField name="title">{(f) => <f.TextControl label="场次名称" />}</form.AppField>
          {!detail && (
            <form.AppField name="initialStatus">
              {(f) => (
                <f.SelectControl
                  label="初始状态"
                  options={[
                    { value: "SCHEDULED", label: "待上架" },
                    { value: "ACTIVE", label: "立即上架" },
                  ]}
                />
              )}
            </form.AppField>
          )}
          <form.AppField name="startsAt">
            {(f) => <f.DateControl label="开始时间（UTC）" timeZone="UTC" />}
          </form.AppField>
          <form.AppField name="scheduledEndsAt">
            {(f) => <f.DateControl label="原定截止时间（UTC）" timeZone="UTC" />}
          </form.AppField>
          <PublicMediaUploadContext
            value={{ begin: uploads.begin, disabled: submitting || locked }}
          >
            <form.Field name="coverUrl">
              {(f) => (
                <PublicMediaInput
                  label="封面链接（可选）"
                  name={f.name}
                  value={f.state.value}
                  errors={f.state.meta.errors}
                  usage="AUCTION_COVER"
                  mediaType="IMAGE"
                  uploadLabel="上传封面"
                  onBlur={f.handleBlur}
                  onChange={f.handleChange}
                />
              )}
            </form.Field>
          </PublicMediaUploadContext>
          <form.AppField name="itemDescription">
            {(f) => <f.TextControl label="标的描述" multiline />}
          </form.AppField>
          <form.AppField name="rulesText">
            {(f) => <f.TextControl label="竞拍规则说明" multiline />}
          </form.AppField>
          <form.AppField name="noticeText">
            {(f) => <f.TextControl label="竞拍须知" multiline />}
          </form.AppField>
        </fieldset>
        <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2 xl:grid-cols-4">
          <legend className="mb-2 text-sm font-semibold">出价、延时与中标资格</legend>
          {ruleNumbers.map(([name, label]) => (
            <form.AppField key={name} name={name}>
              {(f) => <f.TextControl label={label} type="number" />}
            </form.AppField>
          ))}
          <form.AppField name="rewardQualificationCode">
            {(f) => <f.TextControl label="奖励资格编码" />}
          </form.AppField>
          <form.AppField name="rewardQualificationName">
            {(f) => <f.TextControl label="奖励资格名称" />}
          </form.AppField>
        </fieldset>
        <ProblemNotice error={error} onRetry={locked ? onRefresh : undefined} />
        <div className="flex justify-end gap-2">
          {onClose && (
            <Button
              type="text"
              htmlType="button"
              autoInsertSpace={false}
              disabled={submitting}
              onClick={onClose}
            >
              放弃修订
            </Button>
          )}
          <Button
            type="primary"
            htmlType="submit"
            autoInsertSpace={false}
            {...(submitting ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={locked || submitting || uploads.pending}
          >
            {detail ? "保存修订" : "创建场次"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
