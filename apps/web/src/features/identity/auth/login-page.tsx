import { Button } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { AccountInput } from "./account-input";
import { loginSchema } from "./account-schemas";
import { ActionError } from "./action-error";
import { fieldIssues } from "./field-issues";
import { handOffTelegram } from "./pending-telegram";
import { TelegramWidget } from "./telegram-widget";
import { useAuthSession } from "./use-auth-session";

export function LoginPage({ redirect }: { redirect?: string | undefined }): ReactElement {
  const { write, finish } = useAuthSession(redirect);
  const navigate = useNavigate();
  const [error, setError] = useState<{ source: "password" | "telegram"; cause: unknown }>();
  const [telegramBusy, setTelegramBusy] = useState(false);
  const form = useForm({
    defaultValues: { username: "", password: "" },
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value, formApi }) => {
      if (telegramBusy) return;
      setError(undefined);
      try {
        await write((client) =>
          client.POST("/api/v1/public/auth/login", {
            body: { ...value, username: value.username.trim() },
          }),
        );
        await finish();
      } catch (failure) {
        formApi.setErrorMap({ onSubmit: { fields: fieldIssues(failure) } });
        setError({ source: "password", cause: failure });
      }
    },
  });
  return (
    <div className="mx-auto grid max-w-md gap-4">
      <h1 className="text-xl font-semibold tracking-tight">登录</h1>
      <form
        noValidate
        className="grid gap-4 rounded-xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="username">
          {(field) => <AccountInput label="用户名" autoComplete="username" field={field} />}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <AccountInput label="密码" autoComplete="current-password" password field={field} />
          )}
        </form.Field>
        <ActionError
          error={error?.source === "password" && error.cause}
          unauthorizedMessage="用户名或密码不正确，请重新输入。"
        />
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(busy) => (
            <Button type="submit" disabled={busy || telegramBusy}>
              {busy ? "登录中…" : "登录"}
            </Button>
          )}
        </form.Subscribe>
        <TelegramWidget
          onSigned={async (body) => {
            if (form.state.isSubmitting) return;
            setTelegramBusy(true);
            setError(undefined);
            try {
              const { data } = await write((client) =>
                client.POST("/api/v1/public/auth/telegram/login", { body }),
              );
              if (data?.status === "LOGGED_IN") await finish();
              else if (data?.status === "REGISTRATION_REQUIRED" && data.pendingTelegramToken) {
                handOffTelegram(data);
                await navigate({ to: "/register", search: { ...(redirect && { redirect }) } });
              } else throw new Error("Telegram 身份响应无效");
            } catch (failure) {
              setError({ source: "telegram", cause: failure });
            } finally {
              setTelegramBusy(false);
            }
          }}
        />
        <ActionError
          error={error?.source === "telegram" && error.cause}
          unauthorizedMessage="Telegram 验证未通过，请重新授权登录。"
        />
      </form>
      <Link
        to="/register"
        search={{ ...(redirect && { redirect }) }}
        className="inline-flex min-h-11 items-center justify-center text-sm text-primary active:bg-accent"
      >
        创建账号
      </Link>
    </div>
  );
}
