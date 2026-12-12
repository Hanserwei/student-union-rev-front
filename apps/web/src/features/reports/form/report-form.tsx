import { ApiProblemError, type components } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { type ReactElement, type ReactNode, useState } from "react";
import { TraceId } from "../../../lib/trace-id";
import { memberKey } from "../../identity";
import { submitReport } from "../api/report-submission";
import { EvidenceUploader } from "../evidence/evidence-uploader";
import { ReportControl } from "./report-control";
import { type ActiveField, emptyReport, isReportName, reportSchema } from "./report-fields";
import { reportPayload } from "./report-payload";
import { ReportSections } from "./report-sections";
import { ReceiptPage } from "./submission-receipt";

interface ReportFormProps {
  children: ReactNode;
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
  children,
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
      className="grid min-w-0 gap-5 pb-16 wrap-anywhere md:pb-20 [&_:is(input,textarea,button)]:scroll-mt-[calc(var(--header-height)+1rem)] [&_:is(input,textarea,button)]:scroll-mb-[calc(6rem+env(safe-area-inset-bottom))]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (form.state.isSubmitting) return;
        const element = e.currentTarget;
        await form.handleSubmit();
        // 吸底按钮可从任意位置提交，错误可能出现在视口外的第一组字段。
        requestAnimationFrame(() => {
          element.querySelector('[role="alert"]')?.scrollIntoView?.({ block: "center" });
        });
      }}
    >
      {children}
      <ReportSections fields={fields} disabled={submitting}>
        {(spec) =>
          spec.name === "evidences" ? (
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
          )
        }
      </ReportSections>
      {error != null && (
        <div
          role="alert"
          className="rounded-2xl bg-destructive-soft p-4 text-sm leading-relaxed text-destructive-soft-foreground"
        >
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
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto bg-glass px-3.5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-float ring-1 ring-inset ring-highlight backdrop-blur-2xl backdrop-saturate-150 sm:px-6 md:bottom-4 md:max-w-[39rem] md:rounded-3xl">
        <form.Subscribe
          selector={(s) => s.values.evidences.some((item) => item.status !== "ready")}
        >
          {(blocked) => (
            <Button
              type="submit"
              className="min-h-12 w-full rounded-full font-semibold disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 md:min-h-12"
              disabled={submitting || blocked}
            >
              {!submitting && !blocked && <Send size={16} aria-hidden />}
              {submitting ? "正在提交…" : blocked ? "请完成上传或移除失败凭证" : "提交报告"}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}
