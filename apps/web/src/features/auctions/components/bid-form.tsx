import { Button, FieldError, Input, Label } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { type ReactElement, useId, useState } from "react";
import { z } from "zod";
import { ActionError, fieldIssues, issueText } from "../../identity";
import type { AuctionScope } from "../hooks/use-auction-scope";
import { usePlaceBid } from "../hooks/use-place-bid";

interface BidFormProps {
  scope: AuctionScope;
  auctionId: string;
  minimum: number;
  step: number;
  available: number;
  frozen: number;
  onAccepted: () => void;
}

export function BidForm({
  scope,
  auctionId,
  minimum,
  step,
  available,
  frozen,
  onAccepted,
}: BidFormProps): ReactElement {
  const id = useId();
  const [failure, setFailure] = useState<unknown>();
  const { pending, submit } = usePlaceBid(scope, auctionId, onAccepted);
  const schema = z
    .string()
    .regex(/^[0-9]+$/, "请输入正整数积分")
    .refine((value) => Number.isSafeInteger(Number(value)), "请输入有效的积分数")
    .refine((value) => Number(value) >= minimum, `最低出价为 ${minimum} 分`)
    .refine((value) => Number(value) - frozen <= available, "可用积分不足");
  const form = useForm({
    defaultValues: { bidAmount: String(minimum) },
    onSubmit: async ({ value, formApi }) => {
      setFailure(undefined);
      const failure = await submit(Number(value.bidAmount));
      if (!failure) return;
      setFailure(failure.error);
      if (failure.latestMinimum != null)
        formApi.setFieldValue("bidAmount", String(failure.latestMinimum));
      formApi.setErrorMap({ onSubmit: { fields: fieldIssues(failure.error) } });
    },
  });
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="bidAmount" validators={{ onSubmit: schema }}>
        {(field) => {
          const amount = Number(field.state.value);
          const valid =
            /^[0-9]+$/.test(field.state.value) && Number.isSafeInteger(amount) && amount >= minimum;
          const delta = amount - frozen;
          const issues = issueText(field.state.meta.errors);
          return (
            <>
              <div className="grid gap-1.5">
                <Label htmlFor={id}>出价积分</Label>
                <Input
                  id={id}
                  name={field.name}
                  inputMode="numeric"
                  autoComplete="off"
                  className="text-base tabular-nums"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={Boolean(issues)}
                  aria-describedby={issues ? `${id}-error` : undefined}
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  最低 {minimum} 分 · 步长 {step} 分
                </p>
                <FieldError id={`${id}-error`}>{issues}</FieldError>
              </div>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 5].map((n) => (
                  <Button
                    key={n}
                    variant="outline"
                    className="min-h-11 min-w-11 rounded-full px-3 tabular-nums"
                    type="button"
                    onClick={() => field.handleChange(String(minimum + n * step))}
                  >
                    {n === 0 ? "最低价" : `+${n} 步长`}
                  </Button>
                ))}
              </div>
              <div
                className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground tabular-nums"
                aria-live="polite"
              >
                <div>
                  本次新增冻结
                  <p className="mt-1 text-base font-semibold text-primary">
                    {valid ? `${delta} 分` : "—"}
                  </p>
                </div>
                <div>
                  预计剩余可用
                  <p
                    className={`mt-1 text-base font-semibold ${valid && delta > available ? "text-destructive" : "text-foreground"}`}
                  >
                    {valid ? `${available - delta} 分` : "—"}
                  </p>
                </div>
              </div>
            </>
          );
        }}
      </form.Field>
      <ActionError error={failure} />
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(busy) => (
          <Button type="submit" disabled={busy || pending}>
            {busy || pending ? "提交中…" : "确认出价"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
