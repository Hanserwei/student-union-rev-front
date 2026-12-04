import { isConflictError } from "@student-union/api-client";
import { Button, DateTimePicker, FieldError, Input, Textarea } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { localInput } from "../../../lib/utc-input";
import { refreshAfterReview } from "../api/invalidate";
import { reviewClient } from "../api/review-client";
import { CheckField } from "./check-field";

const confirmations = [
  ["adultVerified", "已核验主体年满 18 周岁"],
  ["contentLawful", "已确认内容合法"],
  ["publicationAuthorized", "已确认获得发布授权"],
] as const;
const reportFlags = [
  ["evidenceVerified", "私有体验凭证核验通过（关联信誉）"],
  ["authorizedMediaBonus", "获准公开实拍素材奖励（独立积分奖励）"],
  ["publicSignatureAuthorized", "已获得公开核验署名授权"],
] as const;
const checked = z.boolean().refine((value) => value, "请独立核对并勾选");
const decisionSchema = z.object({
  adultVerified: checked,
  contentLawful: checked,
  publicationAuthorized: checked,
  evidenceVerified: z.boolean(),
  authorizedMediaBonus: z.boolean(),
  publicSignatureAuthorized: z.boolean(),
  note: z.string(),
  publicVerifierLabel: z.string().trim().max(80, "公开署名最多 80 个字符"),
  verifiedAt: localInput
    .or(z.literal(""))
    .refine((v) => !v || new Date(v).getTime() <= Date.now(), "核验时间须为当前或更早的时间"),
});
interface DecisionProps {
  city: string;
  kind: "listings" | "reports";
  id: string;
  version: number;
  readyEvidence?: boolean;
  onRefresh: () => void;
}

export function DecisionForm({
  city,
  kind,
  id,
  version,
  readyEvidence,
  onRefresh,
}: DecisionProps): ReactElement {
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState(false);
  const cache = useQueryClient();
  const report = kind === "reports";
  const form = useForm({
    defaultValues: {
      adultVerified: false,
      contentLawful: false,
      publicationAuthorized: false,
      evidenceVerified: false,
      authorizedMediaBonus: false,
      publicSignatureAuthorized: false,
      publicVerifierLabel: "",
      verifiedAt: "",
      note: "",
    },
    validators: { onSubmit: decisionSchema },
    onSubmit: async ({ value, formApi }) => {
      if (isConflictError(error) || success) return;
      setError(undefined);
      const client = reviewClient(city).fetch;
      // 使用审核员核对资料时的版本。遇到冲突后保留错误并要求重新拉取，再对最新资料逐项确认。
      const body = {
        adultVerified: value.adultVerified,
        contentLawful: value.contentLawful,
        publicationAuthorized: value.publicationAuthorized,
        expectedVersion: version,
      };
      try {
        if (report)
          await client.POST("/api/v1/review/reports/{id}/approve", {
            params: { path: { id } },
            body: {
              ...body,
              evidenceVerified: value.evidenceVerified,
              authorizedMediaBonus: value.authorizedMediaBonus,
              publicSignatureAuthorized: value.publicSignatureAuthorized,
              publicVerifierLabel: value.publicSignatureAuthorized
                ? value.publicVerifierLabel.trim() || null
                : null,
              verifiedAt: value.verifiedAt ? new Date(value.verifiedAt).toISOString() : null,
            },
          });
        else
          await client.POST("/api/v1/review/listings/{listingId}/verify", {
            params: { path: { listingId: id } },
            body: { ...body, note: value.note.trim() || null },
          });
        setSuccess(true);
        await refreshAfterReview(cache, city, kind);
      } catch (failure) {
        setError(failure);
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(failure) } });
      }
    },
  });
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">逐项合规确认</legend>
        {confirmations.map(([name, label]) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <CheckField
                label={label}
                value={field.state.value}
                change={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        ))}
      </fieldset>
      {report ? (
        <>
          <fieldset className="grid gap-3 border-t border-border pt-3">
            <legend className="text-sm font-medium">凭证、奖励与署名</legend>
            {reportFlags.map(([name, label]) => (
              <form.Field key={name} name={name}>
                {(field) => (
                  <CheckField
                    label={label}
                    value={field.state.value}
                    change={field.handleChange}
                    disabled={name === "evidenceVerified" && !readyEvidence}
                    errors={field.state.meta.errors}
                  />
                )}
              </form.Field>
            ))}
          </fieldset>
          <form.Subscribe selector={(s) => s.values.publicSignatureAuthorized}>
            {(authorized) => (
              <form.Field name="publicVerifierLabel">
                {(f) => (
                  <label htmlFor="publicVerifierLabel" className="grid gap-1 text-sm">
                    公开核验署名
                    <Input
                      id="publicVerifierLabel"
                      disabled={!authorized}
                      value={f.state.value}
                      maxLength={80}
                      onChange={(e) => f.handleChange(e.target.value)}
                    />
                    <FieldError>{errorText(f.state.meta.errors)}</FieldError>
                  </label>
                )}
              </form.Field>
            )}
          </form.Subscribe>
          <form.Field name="verifiedAt">
            {(f) => (
              <div className="grid min-w-0 gap-1 text-sm">
                <label htmlFor="verifiedAt">核验时间（本地时间，可选）</label>
                <DateTimePicker
                  id="verifiedAt"
                  timeZone="local"
                  value={f.state.value}
                  onValueChange={f.handleChange}
                  onBlur={f.handleBlur}
                  aria-invalid={Boolean(f.state.meta.errors.length)}
                  aria-describedby="verifiedAt-error"
                />
                <FieldError id="verifiedAt-error">{errorText(f.state.meta.errors)}</FieldError>
              </div>
            )}
          </form.Field>
        </>
      ) : (
        <form.Field name="note">
          {(f) => (
            <label htmlFor="note" className="grid gap-1 text-sm">
              核验备注（可选）
              <Textarea
                id="note"
                value={f.state.value}
                onChange={(e) => f.handleChange(e.target.value)}
              />
              <FieldError>{errorText(f.state.meta.errors)}</FieldError>
            </label>
          )}
        </form.Field>
      )}
      <ProblemNotice error={error} onRetry={isConflictError(error) ? onRefresh : undefined} />
      {success && (
        <p role="status" className="text-sm text-success">
          决定已保存
        </p>
      )}
      <form.Subscribe
        selector={(s) => s.isSubmitting || !confirmations.every(([key]) => s.values[key])}
      >
        {(disabled) => (
          <Button type="submit" disabled={disabled || isConflictError(error) || success}>
            {report ? "批准报告" : "确认档案核验"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
