import { isConflictError } from "@student-union/api-client";
import { Button, Skeleton } from "@student-union/ui";
import { lazy, type ReactElement, Suspense, useId, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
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
  // 在编辑器首次打开时冻结资料及版本，后台重取不能默许覆盖其他管理员的新版本。
  const [snapshot] = useState(existing);
  const row = snapshot?.row,
    editorId = useId();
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
  return (
    <form
      noValidate
      className="grid min-w-0 gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!stale && !form.state.isSubmitting) void form.handleSubmit();
      }}
    >
      {row && <p className="text-sm text-muted-foreground tabular-nums">版本 {row.version}</p>}
      <div className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-2">
        <form.AppField name="title">{(f) => <f.TextControl label="活动标题" />}</form.AppField>
        <form.AppField name="sortOrder">{(f) => <f.TextControl label="排序" />}</form.AppField>
        <form.AppField name="summary">
          {(f) => <f.TextControl label="活动摘要" multiline />}
        </form.AppField>
        <form.AppField name="coverUrl">
          {(f) => <f.TextControl label="封面链接（HTTPS，可选）" type="url" />}
        </form.AppField>
        <form.AppField name="startsAt">
          {(f) => <f.TextControl label="开始时间（UTC，含）" type="datetime-local" />}
        </form.AppField>
        <form.AppField name="endsAt">
          {(f) => <f.TextControl label="结束时间（UTC，不含）" type="datetime-local" />}
        </form.AppField>
      </div>
      <form.Field name="body">
        {(f) => (
          <Suspense fallback={<Skeleton className="h-72" />}>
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
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(busy) => (
          <Button className="justify-self-start" type="submit" disabled={busy || stale}>
            {busy ? "保存中…" : row ? "保存活动" : "创建活动"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
