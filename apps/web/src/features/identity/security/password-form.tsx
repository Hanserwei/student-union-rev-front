import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { type ReactElement, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { AccountInput } from "../auth/account-input";
import { passwordSchema } from "../auth/account-schemas";
import { ActionError } from "../auth/action-error";
import { fieldIssues } from "../auth/field-issues";

export function PasswordForm({ onExpired }: { onExpired: () => Promise<void> }): ReactElement {
  const city = useCityCode();
  const [error, setError] = useState<unknown>();
  const [saved, setSaved] = useState(false);
  const form = useForm({
    defaultValues: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
    validators: { onSubmit: passwordSchema },
    onSubmit: async ({ value, formApi }) => {
      setError(undefined);
      setSaved(false);
      try {
        await createWebClient({ getCityCode: () => city }).fetch.POST("/api/v1/me/password", {
          body: value,
        });
        formApi.reset();
        setSaved(true);
      } catch (failure) {
        if (isUnauthorizedError(failure)) {
          await onExpired();
          return;
        }
        formApi.setErrorMap({ onSubmit: { fields: fieldIssues(failure) } });
        setError(failure);
      }
    },
  });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      className="grid min-w-0 gap-4"
    >
      <h2 className="font-semibold">修改密码</h2>
      <form.Field name="currentPassword">
        {(field) => (
          <AccountInput label="当前密码" autoComplete="current-password" password field={field} />
        )}
      </form.Field>
      <form.Field name="newPassword">
        {(field) => (
          <AccountInput
            label="新密码"
            hint="至少 8 位，包含字母和数字"
            autoComplete="new-password"
            password
            field={field}
          />
        )}
      </form.Field>
      <form.Field name="confirmNewPassword">
        {(field) => (
          <AccountInput label="确认新密码" autoComplete="new-password" password field={field} />
        )}
      </form.Field>
      <ActionError error={error} />
      {saved && (
        <p role="status" className="text-sm text-success">
          密码已更新，其他设备需要重新登录。
        </p>
      )}
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(busy) => (
          <Button
            type="submit"
            className="mt-1 min-h-12 rounded-full text-base font-semibold"
            disabled={busy}
          >
            {busy ? "保存中…" : "保存新密码"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
