import { AppstoreOutlined, LockOutlined, UserOutlined } from "@ant-design/icons";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { theme as antdTheme, Button, Card, Form, Input, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { publicClient } from "../../lib/clients";
import { errorText, remoteFieldErrors } from "../../lib/forms/field-errors";
import { ProblemNotice } from "../../lib/problem-notice";
import { consoleHome, readSession, sessionChanged } from "../../lib/session";

const schema = z.object({
  username: z.string().trim().min(1, "请填写用户名"),
  password: z.string().min(1, "请填写密码"),
});

export function LoginPage(): ReactElement {
  const { token } = antdTheme.useToken();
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
          to: consoleHome(session),
          replace: true,
        });
      } catch (failure) {
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(failure) } });
        setError(failure);
      }
    },
  });
  return (
    <main
      className="grid min-h-dvh place-items-center p-5"
      style={{ background: token.colorBgLayout }}
    >
      <div className="w-full max-w-sm">
        <Space size="small" className="mb-5">
          <span
            className="grid size-8 place-items-center rounded-md text-base"
            style={{ background: token.colorPrimary, color: token.colorTextLightSolid }}
          >
            <AppstoreOutlined aria-hidden="true" />
          </span>
          <Typography.Text strong className="text-base">
            Student Union
          </Typography.Text>
        </Space>
        <Card>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <div>
              <Typography.Title level={3} className="m-0!">
                控制台登录
              </Typography.Title>
              <Typography.Text type="secondary">使用审核员或管理员账号进入工作台</Typography.Text>
            </div>
            {/* 仅借用 Form 垂直布局样式与 Form.Item 校验展示态，状态与提交仍由 TanStack Form 驱动。 */}
            <Form component={false} layout="vertical">
              {(["username", "password"] as const).map((name) => (
                <form.Field key={name} name={name}>
                  {(field) => {
                    const message = errorText(field.state.meta.errors);
                    const invalid = field.state.meta.errors.length > 0;
                    const inputProps = {
                      id: name,
                      autoComplete: name === "username" ? "username" : "current-password",
                      "aria-invalid": invalid,
                      value: field.state.value,
                      onBlur: field.handleBlur,
                      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                        field.handleChange(event.target.value),
                    };
                    return (
                      <Form.Item
                        label={name === "username" ? "用户名" : "密码"}
                        htmlFor={name}
                        className="mb-0!"
                        {...(message ? { validateStatus: "error" as const, help: message } : {})}
                      >
                        {name === "password" ? (
                          <Input.Password
                            {...inputProps}
                            prefix={<LockOutlined aria-hidden="true" />}
                          />
                        ) : (
                          <Input {...inputProps} prefix={<UserOutlined aria-hidden="true" />} />
                        )}
                      </Form.Item>
                    );
                  }}
                </form.Field>
              ))}
            </Form>
            <ProblemNotice error={error} />
            <form.Subscribe selector={(s) => s.isSubmitting}>
              {(busy) => (
                <Button type="primary" htmlType="submit" block loading={busy}>
                  {busy ? "登录中…" : "登录"}
                </Button>
              )}
            </form.Subscribe>
          </form>
        </Card>
      </div>
    </main>
  );
}
