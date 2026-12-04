import { Button, FieldError, Input, Label } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Layers2 } from "lucide-react";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { publicClient } from "../../lib/clients";
import { errorText, remoteFieldErrors } from "../../lib/forms/field-errors";
import { ProblemNotice } from "../../lib/problem-notice";
import { hasConsoleAccess, readSession, sessionChanged } from "../../lib/session";

const schema = z.object({
  username: z.string().trim().min(1, "请填写用户名"),
  password: z.string().min(1, "请填写密码"),
});
export function LoginPage(): ReactElement {
  const client = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState<unknown>();
  const form = useForm({
    defaultValues: { username: "", password: "" },
    validators: { onSubmit: schema },
    onSubmit: async ({ value, formApi }) => {
      setError(undefined);
      try {
        await publicClient.fetch.POST("/api/v1/public/auth/login", { body: schema.parse(value) });
        await sessionChanged(client);
        router.clearCache();
        const session = await readSession(client);
        if (!session) throw new Error("登录会话已失效，请重新登录。");
        await router.navigate({
          to: hasConsoleAccess(session) ? "/review/listings" : "/forbidden",
          replace: true,
        });
      } catch (failure) {
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(failure) } });
        setError(failure);
      }
    },
  });
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2 font-semibold">
          <Layers2 className="text-primary" />
          Student Union
        </div>
        <form
          className="grid gap-5 rounded-lg border bg-card p-6 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <h1 className="text-xl font-semibold">控制台登录</h1>
          {(["username", "password"] as const).map((name) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <div className="grid gap-1.5">
                  <Label htmlFor={name}>{name === "username" ? "用户名" : "密码"}</Label>
                  <Input
                    id={name}
                    autoComplete={name === "username" ? "username" : "current-password"}
                    type={name === "password" ? "password" : "text"}
                    aria-invalid={field.state.meta.errors.length > 0}
                    aria-describedby={field.state.meta.errors.length ? `${name}-error` : undefined}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  <FieldError id={`${name}-error`}>{errorText(field.state.meta.errors)}</FieldError>
                </div>
              )}
            </form.Field>
          ))}
          <ProblemNotice error={error} />
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(busy) => (
              <Button type="submit" disabled={busy}>
                {busy ? "登录中…" : "登录"}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </div>
    </main>
  );
}
