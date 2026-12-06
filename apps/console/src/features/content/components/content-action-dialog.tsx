import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { Button, Modal, Typography } from "antd";
import { type ReactElement, useEffect, useState } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { actionLabel, type ContentAction, changeContent } from "../api/publication";
import type { ContentRow } from "../api/queries";
import type { ContentKind } from "../schemas/kinds";
import { utcInput, utcIso } from "../schemas/time";

export interface ActionSelection {
  action: ContentAction;
  row: ContentRow;
}

interface Props extends ActionSelection {
  kind: ContentKind;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onSaved: () => Promise<void>;
}

export function ContentActionDialog({
  kind,
  action,
  row,
  onClose,
  onRefresh,
  onSaved,
}: Props): ReactElement {
  // 弹窗通过外层条件挂载控制开关，直接卸载会跳过 Modal 的 afterClose；
  // 在 Modal 接管焦点前记录触发元素，关闭卸载后把键盘焦点还原给仍挂在文档上的入口控件。
  const [trigger] = useState<HTMLElement | null>(() =>
    typeof document !== "undefined" && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  useEffect(
    () => () => {
      if (trigger?.isConnected) {
        queueMicrotask(() => {
          if (trigger.isConnected) trigger.focus();
        });
      }
    },
    [trigger],
  );

  const schedule = action === "publish" && kind !== "faqs";
  const label = actionLabel(action, row);
  const destructive = action === "unpublish" || (action === "status" && row.enabled);
  const { error, submit } = useEditorSave(async (v: { publishedAt: string }) => {
    await changeContent(kind, row, action, v.publishedAt ? utcIso(v.publishedAt) : null);
    await onSaved();
  });
  const form = useEditorForm({
    defaultValues: { publishedAt: "" },
    validators: {
      onSubmit: z.object({ publishedAt: utcInput.or(z.literal("")) }),
    },
    onSubmit: submit,
  });

  return (
    <form.Subscribe selector={(s) => s.isSubmitting}>
      {(busy) => (
        <Modal
          open
          title={`${label}${row.title}`}
          destroyOnHidden
          closable={!busy}
          keyboard={!busy}
          mask={{ closable: false }}
          footer={null}
          onCancel={() => {
            if (!busy) onClose();
          }}
        >
          <Typography.Paragraph type="secondary" className="mb-3!">
            {row.city || "全站"}
            {schedule && "。留空立即发布，预约时间是公开可见的起点。"}
            {action === "pin" &&
              (row.pinned
                ? "。取消置顶后将移出置顶区域，不影响当前发布状态。"
                : "。置顶后将自动排入当前范围置顶末尾；如需调整置顶先后顺序，请使用列表页的「调整置顶排序」。")}
            {action === "feature" &&
              (row.featured
                ? "。取消精选后将移出精选展示，不影响当前发布状态。"
                : "。设为精选后将进入精选展示，不会回退草稿状态。")}
          </Typography.Paragraph>
          <form
            className="grid gap-3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && !isConflictError(error)) void form.handleSubmit();
            }}
          >
            {schedule && (
              <form.AppField name="publishedAt">
                {(f) => <f.DateControl timeZone="UTC" label="预约发布时间（UTC，可选）" />}
              </form.AppField>
            )}
            <ProblemNotice
              error={error}
              onRetry={isConflictError(error) ? () => void onRefresh() : undefined}
            />
            <div className="flex justify-end gap-2 pt-1">
              <Button htmlType="button" autoInsertSpace={false} disabled={busy} onClick={onClose}>
                取消
              </Button>
              <Button
                type="primary"
                danger={destructive}
                htmlType="submit"
                autoInsertSpace={false}
                {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
                disabled={busy || isConflictError(error)}
              >
                确认{label}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </form.Subscribe>
  );
}
