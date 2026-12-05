import type { components } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Typography } from "antd";
import { type ReactElement, useState } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { refreshOperations } from "../api/invalidate";
import { mediaKey, purgeAssets } from "../api/media";
import { purgeFormSchema } from "../schemas/maintenance";

export function PurgeAction(): ReactElement {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<components["schemas"]["EvidencePurgeResult"]>();

  return (
    <div className="grid justify-items-start gap-2">
      <Button danger autoInsertSpace={false} onClick={() => setOpen(true)}>
        人工销毁凭证
      </Button>
      {receipt && (
        <Alert
          role="status"
          type="success"
          showIcon
          className="tabular-nums"
          title={
            <>
              已销毁过期资产 {receipt.purgedExpiredCount} 份、孤立资产 {receipt.purgedOrphanCount}{" "}
              份。
              {receipt.hasMoreExpired && "仍有过期资产待销毁。"}
              {receipt.hasMoreOrphans && "仍有孤立资产待销毁。"}
              {!receipt.hasMoreExpired && !receipt.hasMoreOrphans && "两类队列均已清空。"}
            </>
          }
        />
      )}
      {open && (
        <PurgeDialog
          onClose={() => setOpen(false)}
          onComplete={async (result) => {
            setReceipt(result);
            setOpen(false);
            await refreshOperations(cache, mediaKey);
          }}
        />
      )}
    </div>
  );
}

function PurgeDialog({
  onClose,
  onComplete,
}: {
  onClose: () => void;
  onComplete: (result: components["schemas"]["EvidencePurgeResult"]) => Promise<void>;
}): ReactElement {
  const { error, submit } = useEditorSave<z.input<typeof purgeFormSchema>>(async (value) => {
    const receipt = await purgeAssets({
      limit: Number(value.limit),
      includeOrphans: value.includeOrphans,
      reason: value.reason.trim(),
    });
    await onComplete(receipt);
  });
  const form = useEditorForm({
    defaultValues: { limit: "50", includeOrphans: true, reason: "" },
    validators: { onSubmit: purgeFormSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);

  return (
    <EditorDialog
      confirmLabel="确认销毁"
      destructive
      title="人工销毁凭证"
      onClose={onClose}
      onSave={() => form.handleSubmit()}
      busy={busy}
      error={error}
    >
      <Typography.Paragraph type="secondary" className="mb-0!">
        销毁作用于全站，两类资产分别按上限处理。凭证内容一经销毁无法恢复。
      </Typography.Paragraph>
      <form.AppField name="limit">
        {(f) => <f.TextControl label="每类销毁上限（1–200）" type="number" />}
      </form.AppField>
      <form.AppField name="includeOrphans">
        {(f) => <f.ToggleControl label="同时销毁超龄孤立资产" />}
      </form.AppField>
      <form.AppField name="reason">
        {(f) => <f.TextControl label="操作理由" multiline />}
      </form.AppField>
    </EditorDialog>
  );
}
