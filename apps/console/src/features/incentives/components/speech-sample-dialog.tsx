import { useStore } from "@tanstack/react-form";
import { type ReactElement, useState } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { utcIso, utcValue } from "../../../lib/utc-input";
import { recordSample } from "../api/config";
import { sampleSchema } from "../schemas/config";

interface Props {
  statDate: string;
  onClose: () => void;
  onSaved: (day: string) => Promise<void>;
}
export function SpeechSampleDialog({ statDate, onClose, onSaved }: Props): ReactElement {
  const { submit, error } = useEditorSave<z.input<typeof sampleSchema>>(async (v) => {
    await recordSample({
      ...v,
      telegramUserId: Number(v.telegramUserId),
      messageCount: Number(v.messageCount),
      sampledAt: utcIso(v.sampledAt),
    });
    await onSaved(v.statDate);
  });
  const [sampledAt] = useState(() => utcValue(new Date().toISOString()));
  const form = useEditorForm({
    defaultValues: {
      telegramUserId: "",
      statDate,
      messageCount: "",
      sampledAt,
    },
    validators: { onSubmit: sampleSchema },
    onSubmit: submit,
  });
  return (
    <EditorDialog
      title="补录 Telegram 发言采样"
      error={error}
      busy={useStore(form.store, (s) => s.isSubmitting)}
      onClose={onClose}
      onSave={() => form.handleSubmit()}
    >
      <form.AppField name="telegramUserId">
        {(f) => <f.TextControl type="number" label="Telegram 用户 ID" />}
      </form.AppField>
      <form.AppField name="statDate">
        {(f) => <f.DateControl timeZone="UTC" dateOnly label="统计日期（UTC）" />}
      </form.AppField>
      <form.AppField name="messageCount">
        {(f) => <f.TextControl type="number" label="累计发言数" />}
      </form.AppField>
      <form.AppField name="sampledAt">
        {(f) => <f.DateControl timeZone="UTC" label="采样时间（UTC）" />}
      </form.AppField>
    </EditorDialog>
  );
}
