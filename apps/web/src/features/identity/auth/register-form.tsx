import type { TurnstileInstance } from "@marsidev/react-turnstile";
import type { components } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { Link, useLocation } from "@tanstack/react-router";
import { type ReactElement, useRef, useState, useSyncExternalStore } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { AccountInput } from "./account-input";
import { registerSchema } from "./account-schemas";
import { ActionError } from "./action-error";
import { fieldIssues, issueText } from "./field-issues";
import { readTelegram, subscribeTelegram } from "./pending-telegram";
import { RegistrationTurnstile } from "./registration-turnstile";
import { useAuthSession } from "./use-auth-session";

interface RegisterFormProps {
  redirect?: string | undefined;
  inviteCode?: string | undefined;
  challenge: components["schemas"]["RegistrationChallenge"];
}

export function RegisterForm({ redirect, inviteCode, challenge }: RegisterFormProps): ReactElement {
  const { write, finish } = useAuthSession(redirect);
  const flow = useLocation({ select: (location) => location.state.telegramRegistration });
  const pending = useSyncExternalStore(subscribeTelegram, () => readTelegram(flow));
  const widget = useRef<TurnstileInstance>(undefined);
  const [error, setError] = useState<unknown>();
  const [challengeHint, setChallengeHint] = useState("");
  const form = useForm({
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
      inviteCode: inviteCode ?? "",
      captchaToken: "",
      pendingTelegramToken: "",
    },
    validators: { onSubmit: registerSchema },
    onSubmit: async ({ value, formApi }) => {
      setError(undefined);
      if (challenge.enabled && !value.captchaToken) {
        formApi.setErrorMap({ onSubmit: { fields: { captchaToken: "请先完成人机验证" } } });
        return;
      }
      // 另一标签页可能已切换账号；提交时再读取，避免沿用表单挂载时的旧凭据。
      const token = readTelegram(flow)?.pendingTelegramToken;
      try {
        await write((client) =>
          client.POST("/api/v1/public/auth/register", {
            body: {
              username: value.username,
              password: value.password,
              confirmPassword: value.confirmPassword,
              ...(value.inviteCode.trim() && { inviteCode: value.inviteCode.trim() }),
              ...(challenge.enabled && { captchaToken: value.captchaToken }),
              ...(token && { pendingTelegramToken: token }),
            },
          }),
        );
        await finish();
      } catch (failure) {
        if (challenge.enabled) {
          // 验证码为一次性令牌；请求失败后也无法确认是否已被服务端消费。
          formApi.setFieldValue("captchaToken", "");
          widget.current?.reset();
          setChallengeHint("人机验证已刷新，请重新验证后提交。");
        }
        formApi.setErrorMap({ onSubmit: { fields: fieldIssues(failure) } });
        setError(failure);
      }
    },
  });
  return (
    <>
      <form
        className="grid min-w-0 gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="pendingTelegramToken">
          {(field) =>
            pending?.pendingTelegramToken && (
              <div className="grid gap-2">
                <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface-subtle p-3">
                  <CoverImage src={pending.avatarUrl} className="size-11 rounded-full" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {pending.displayName || "Telegram 用户"}
                    </p>
                    <p className="text-sm text-muted-foreground">注册后将绑定此 Telegram 账号</p>
                  </div>
                </div>
                {field.state.meta.errors.length > 0 && (
                  <FieldError>{issueText(field.state.meta.errors)}</FieldError>
                )}
              </div>
            )
          }
        </form.Field>
        <form.Field name="username">
          {(field) => (
            <AccountInput
              label="用户名"
              hint="3–32 位，可用字母、数字、下划线、点或短横线"
              autoComplete="username"
              field={field}
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <AccountInput
              label="密码"
              hint="至少 8 位，包含字母和数字"
              password
              autoComplete="new-password"
              field={field}
            />
          )}
        </form.Field>
        <form.Field name="confirmPassword">
          {(field) => (
            <AccountInput label="确认密码" password autoComplete="new-password" field={field} />
          )}
        </form.Field>
        <form.Field name="inviteCode">
          {(field) => <AccountInput label="邀请码（选填）" autoComplete="off" field={field} />}
        </form.Field>
        <form.Field name="captchaToken">
          {(field) =>
            challenge.enabled &&
            challenge.siteKey && (
              <div className="grid gap-2">
                <RegistrationTurnstile
                  chinaEndpoint={challenge.chinaEndpoint}
                  ref={widget}
                  siteKey={challenge.siteKey}
                  aria-label="人机验证"
                  options={{
                    ...(challenge.action && { action: challenge.action }),
                    size: "flexible",
                    responseField: false,
                  }}
                  onSuccess={(token) => {
                    field.handleChange(token);
                    setChallengeHint("");
                  }}
                  onExpire={() => {
                    field.handleChange("");
                    setChallengeHint("验证已过期，请重新验证。");
                  }}
                  onTimeout={() => {
                    field.handleChange("");
                    setChallengeHint("验证已超时，请重试。");
                  }}
                  onError={() => {
                    field.handleChange("");
                    setChallengeHint("验证服务暂时不可用，正在重试。");
                  }}
                />
                {challengeHint && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {challengeHint}
                  </p>
                )}
                {field.state.meta.errors.length > 0 && (
                  <FieldError>{issueText(field.state.meta.errors)}</FieldError>
                )}
              </div>
            )
          }
        </form.Field>
        <ActionError error={error} />
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(busy) => (
            <Button
              type="submit"
              className="mt-1 min-h-12 rounded-full text-base font-semibold"
              disabled={busy}
            >
              {busy ? "正在注册…" : "注册"}
            </Button>
          )}
        </form.Subscribe>
      </form>
      <Link
        to="/login"
        search={{ ...(redirect && { redirect }) }}
        className="inline-flex min-h-11 items-center justify-center rounded-full text-sm font-medium text-primary hover:bg-primary-soft active:bg-accent"
      >
        已有账号，去登录
      </Link>
    </>
  );
}
