import { ApiProblemError, type components } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { TraceId } from "../../../lib/trace-id";
import { memberKey } from "../../identity";
import { submitReport } from "../api/report-submission";
import { EvidenceUploader } from "../evidence/evidence-uploader";
import { ReportControl } from "./report-control";
import {
  type ActiveField,
  emptyReport,
  fieldLabels,
  isReportName,
  reportSchema,
} from "./report-fields";
import { reportPayload } from "./report-payload";
import { ReceiptPage } from "./submission-receipt";

interface ReportFormProps {
  fields: ActiveField[];
  maxEvidenceCount: number;
  displayCode: string;
  city: string | undefined;
  member: components["schemas"]["MyAccount"] | null;
}

function messages(errors: readonly unknown[]): string {
  return errors
    .flatMap((error) =>
      typeof error === "string"
        ? [error]
        : error &&
            typeof error === "object" &&
            "message" in error &&
            typeof error.message === "string"
          ? [error.message]
          : [],
    )
    .join(" ");
}

export function ReportForm({
  fields,
  maxEvidenceCount,
  displayCode,
  city,
  member,
}: ReportFormProps): ReactElement {
  const client = useQueryClient();
  const [receipt, setReceipt] = useState<components["schemas"]["SubmissionReceipt"]>();
  const [error, setError] = useState<unknown>();
  const form = useForm({
    defaultValues: emptyReport(Boolean(member)),
    validators: { onSubmit: reportSchema(fields) },
    onSubmit: async ({ value, formApi }) => {
      if (value.evidences.some((item) => item.status !== "ready")) return;
      setError(undefined);
      try {
        const result = await submitReport(
          city,
          displayCode,
          reportPayload(value, fields, Boolean(member)),
        );
        setReceipt(result);
        // 回执替代草稿后立即丢弃认领令牌；缩略图由上传器卸载时统一释放。
        formApi.reset();
        if (member)
          void client.invalidateQueries({ queryKey: ["me", memberKey(member), "reports"] });
      } catch (reason) {
        if (reason instanceof ApiProblemError && reason.status < 500) {
          const errors: Record<string, string[]> = {};
          for (const { field, message } of reason.fieldErrors) {
            const name = field.split(/[.[]/)[0];
            if (name && isReportName(name)) errors[name] = [...(errors[name] ?? []), message];
          }
          formApi.setErrorMap({ onSubmit: { fields: errors } });
        }
        setError(reason);
      }
    },
  });
  const submitting = useStore(form.store, (state) => state.isSubmitting);
  if (receipt)
    return <ReceiptPage receipt={receipt} displayCode={displayCode} member={Boolean(member)} />;
  return (
    <form
      noValidate
      className="grid gap-3 pb-[calc(4rem+env(safe-area-inset-bottom))]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.state.isSubmitting) void form.handleSubmit();
      }}
    >
      {fields.map((spec) => (
        <fieldset
          key={spec.name}
          disabled={submitting}
          className="min-w-0 space-y-2 rounded-xl border border-border bg-card px-4 pb-4 pt-2"
        >
          <legend className="px-1 text-sm font-semibold">
            {fieldLabels[spec.name]}
            {spec.required && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">必填</span>
            )}
          </legend>
          {spec.name === "evidences" ? (
            <form.Field name="evidences">
              {(field) => (
                <>
                  <EvidenceUploader
                    city={city}
                    limit={Math.min(9, maxEvidenceCount ?? 9, spec.maxItems ?? 9)}
                    items={field.state.value}
                    update={field.handleChange}
                  />
                  <FieldError>{messages(field.state.meta.errors)}</FieldError>
                </>
              )}
            </form.Field>
          ) : (
            <form.Field name={spec.name}>
              {(field) => (
                <>
                  <ReportControl
                    spec={spec}
                    member={Boolean(member)}
                    value={field.state.value}
                    invalid={field.state.meta.errors.length > 0}
                    change={field.handleChange}
                    blur={field.handleBlur}
                  />
                  <FieldError id={`report-${spec.name}-error`}>
                    {messages(field.state.meta.errors)}
                  </FieldError>
                </>
              )}
            </form.Field>
          )}
        </fieldset>
      ))}
      {error != null && (
        <div role="alert" className="rounded-xl border border-destructive p-3 text-sm">
          {error instanceof ApiProblemError
            ? error.status === 404
              ? "档案已下架，请返回档案详情确认。"
              : error.status === 409
                ? `投稿状态冲突，请确认后重试。${error.message}`
                : error.message
            : "未能提交报告，请检查网络后重试。"}
          {error instanceof ApiProblemError && error.status >= 500 && error.traceId && (
            <TraceId value={error.traceId} />
          )}
        </div>
      )}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-2xl px-3.5 py-2 sm:px-6">
          <form.Subscribe
            selector={(s) => s.values.evidences.some((item) => item.status !== "ready")}
          >
            {(blocked) => (
              <Button type="submit" className="min-h-11 w-full" disabled={submitting || blocked}>
                {submitting ? "正在提交…" : blocked ? "请完成上传或移除失败凭证" : "提交报告"}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </div>
    </form>
  );
}
