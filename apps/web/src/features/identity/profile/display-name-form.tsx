import { Button } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { type ReactElement, useState } from "react";
import { updateDisplayName } from "../api/profile";
import { AccountInput } from "../auth/account-input";
import { ActionError } from "../auth/action-error";
import { fieldIssues } from "../auth/field-issues";
import { displayNameSchema, normalizeDisplayName } from "../schemas/display-name";

interface DisplayNameFormProps {
  initialValue: string;
  onSaved: () => Promise<void>;
  onError: (failure: unknown) => Promise<void>;
}

export function DisplayNameForm({
  initialValue,
  onSaved,
  onError,
}: DisplayNameFormProps): ReactElement {
  const [error, setError] = useState<unknown>();
  const [saved, setSaved] = useState(false);
  const form = useForm({
    defaultValues: { displayName: initialValue },
    listeners: {
      onChange: () => {
        setSaved(false);
        setError(undefined);
      },
    },
    onSubmit: async ({ value, formApi }) => {
      const displayName = normalizeDisplayName(value.displayName);
      if (displayName === initialValue) return;
      setError(undefined);
      setSaved(false);
      try {
        await updateDisplayName(displayName);
        await onSaved();
        formApi.reset({ displayName });
        setSaved(true);
      } catch (failure) {
        formApi.setErrorMap({ onSubmit: { fields: fieldIssues(failure) } });
        setError(failure);
        await onError(failure);
      }
    },
  });
  return (
    <form
      noValidate
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="displayName" validators={{ onSubmit: displayNameSchema }}>
        {(field) => <AccountInput label="公开昵称" autoComplete="nickname" field={field} />}
      </form.Field>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">
        用于会员卡标题和署名发布的公开报告。匿名报告隐藏昵称，排行与竞拍仅展示脱敏昵称。
      </p>
      <ActionError error={error} />
      {saved && (
        <p role="status" className="text-sm text-success">
          公开昵称已更新。
        </p>
      )}
      <form.Subscribe selector={(state) => [state.isSubmitting, state.values.displayName] as const}>
        {([busy, value]) => (
          <Button
            type="submit"
            className="mt-1 min-h-12 rounded-full text-base font-semibold"
            disabled={busy || normalizeDisplayName(value) === initialValue}
          >
            {busy ? "保存中…" : "保存昵称"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
