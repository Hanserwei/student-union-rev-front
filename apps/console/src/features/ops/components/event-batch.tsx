import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { useStore } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { eventKey, resubmitFailed } from "../api/events";
import { refreshOperations } from "../api/invalidate";
import { batchFormSchema } from "../schemas/maintenance";

type BatchRequest = components["schemas"]["FailedResubmissionRequest"];
type BatchResult = components["schemas"]["FailedResubmissionResult"];
export function EventBatch(): ReactElement {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [lastBatch, setLastBatch] = useState<{ request: BatchRequest; receipt: BatchResult }>();
  const batch = useMutation({
    mutationFn: resubmitFailed,
    onSuccess: async (receipt, request) => {
      setLastBatch({ receipt, request });
      setOpen(false);
      await refreshOperations(cache, eventKey);
    },
  });
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="outline"
        disabled={batch.isPending}
        onClick={() => {
          batch.reset();
          setOpen(true);
        }}
      >
        批量重投失败事件
      </Button>
      {lastBatch && (
        <div className="grid justify-items-start gap-2 rounded-md border bg-card p-3 text-sm tabular-nums">
          <p role="status">
            本批匹配 {lastBatch.receipt.matchedCount} 条，实际接受重投{" "}
            {lastBatch.receipt.resubmittedCount} 条。
            {lastBatch.receipt.hasMore ? "仍有后续候选。" : "已处理到最后一批。"}
          </p>
          {lastBatch.receipt.hasMore && (
            <Button
              size="sm"
              variant="outline"
              disabled={batch.isPending}
              onClick={() => batch.mutate(lastBatch.request)}
            >
              继续下一批
            </Button>
          )}
        </div>
      )}
      {!open && batch.error && <ProblemNotice error={batch.error} />}
      {open && (
        <BatchDialog
          onClose={() => setOpen(false)}
          send={async (request) => {
            await batch.mutateAsync(request);
          }}
        />
      )}
    </div>
  );
}
function BatchDialog({
  onClose,
  send,
}: {
  onClose: () => void;
  send: (request: BatchRequest) => Promise<void>;
}): ReactElement {
  const { error, submit } = useEditorSave<z.input<typeof batchFormSchema>>(async (value) => {
    await send({ olderThanSeconds: Number(value.olderThanSeconds), reason: value.reason.trim() });
  });
  const form = useEditorForm({
    defaultValues: { olderThanSeconds: "0", reason: "" },
    validators: { onSubmit: batchFormSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);
  return (
    <EditorDialog
      confirmLabel="确认重投"
      title="批量重投失败事件"
      onClose={onClose}
      onSave={() => form.handleSubmit()}
      busy={busy}
      error={error}
    >
      <p className="text-sm text-muted-foreground">
        按发布时间从早到晚重投全站失败事件，单批最多 100 条。
      </p>
      <form.AppField name="olderThanSeconds">
        {(f) => <f.TextControl label="至少已发布秒数（0–86400）" type="number" />}
      </form.AppField>
      <form.AppField name="reason">
        {(f) => <f.TextControl label="操作理由" multiline />}
      </form.AppField>
    </EditorDialog>
  );
}
