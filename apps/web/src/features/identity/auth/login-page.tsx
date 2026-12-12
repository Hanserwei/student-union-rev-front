import { Button } from "@student-union/ui";
import { useForm, useStore } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { memberKey, meQueryOptions } from "../api/session";
import { AccountHeading } from "./account-heading";
import { AccountInput } from "./account-input";
import { loginSchema } from "./account-schemas";
import { ActionError } from "./action-error";
import { fieldIssues } from "./field-issues";
import { clearTelegram, handOffTelegram } from "./pending-telegram";
import { TelegramWidget } from "./telegram-widget";
import { useAuthSession } from "./use-auth-session";

export function LoginPage({ redirect }: { redirect?: string | undefined }): ReactElement {
  const { write, finish } = useAuthSession(redirect);
  const navigate = useNavigate();
  const session = useQuery({ ...meQueryOptions(), enabled: false });
  const [error, setError] = useState<{ source: "password" | "telegram"; cause: unknown }>();
  const [telegramBusy, setTelegramBusy] = useState(false);
  const form = useForm({
    defaultValues: { username: "", password: "" },
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value, formApi }) => {
      if (telegramBusy) return;
      clearTelegram();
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
  const passwordBusy = useStore(form.store, (state) => state.isSubmitting);
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-5 sm:py-5">
      <AccountHeading title="登录" hint="欢迎回来，继续查看你的收藏和积分。" />
      <form
        noValidate
        className="grid min-w-0 gap-4"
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
        <Button
          type="submit"
          className="mt-1 min-h-12 rounded-full text-base font-semibold"
          disabled={passwordBusy || telegramBusy}
        >
          {passwordBusy ? "登录中…" : "登录"}
        </Button>
        <TelegramWidget
          key={memberKey(session.data)}
          disabled={passwordBusy}
          onSigned={async (body, isCurrent) => {
            if (form.state.isSubmitting) return;
            setTelegramBusy(true);
            setError(undefined);
            try {
              const { data } = await write((client) =>
                client.POST("/api/v1/public/auth/telegram/login", { body }),
              );
              if (data?.status === "LOGGED_IN") await finish(isCurrent());
              else if (!isCurrent()) return;
              else if (data?.status === "REGISTRATION_REQUIRED" && data.pendingTelegramToken) {
                const flow = handOffTelegram(data);
                await navigate({
                  to: "/register",
                  search: { ...(redirect && { redirect }) },
                  state: { telegramRegistration: flow },
                });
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
        className="inline-flex min-h-11 items-center justify-center rounded-full text-sm font-medium text-primary hover:bg-primary-soft active:bg-accent"
      >
        创建账号
      </Link>
    </div>
  );
}
