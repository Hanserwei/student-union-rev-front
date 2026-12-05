import { roleLabels } from "@student-union/domain";
import { useStore } from "@tanstack/react-form";
import { Alert, Checkbox, Form, Typography } from "antd";
import { type ReactElement, useId } from "react";
import { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { replaceCities, replaceRoles } from "../api/governance";
import type { UserDetail } from "../api/queries";
import { assignableRole, reasonField } from "../schemas/governance";

interface GrantEditorProps {
  kind: "roles" | "cityCodes";
  cities?: { value: string; label: string }[];
  userId: string;
  user: UserDetail;
  self: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => Promise<void>;
}

export function GrantEditor({
  kind,
  cities = [],
  userId,
  user,
  self,
  onClose,
  onRefresh,
  onSuccess,
}: GrantEditorProps): ReactElement {
  const id = useId();
  const roles = kind === "roles";
  const options = roles
    ? assignableRole.options.map((value) => ({ value, label: roleLabels[value] }))
    : cities;
  const initialCities = user.grantedReviewCities ?? [];
  const unavailable = initialCities.filter((v) => !cities.some((c) => c.value === v));
  const schema = z
    .object({ roles: z.array(z.string()), cityCodes: z.array(z.string()), reason: reasonField })
    .superRefine((v, ctx) => {
      if (roles && v.roles.length === 0) {
        ctx.addIssue({ code: "custom", path: ["roles"], message: "至少选择一个角色" });
      }
      if (roles && self && !v.roles.includes("ADMIN")) {
        ctx.addIssue({
          code: "custom",
          path: ["roles"],
          message: "当前登录账号必须保留管理员角色",
        });
      }
    });
  const { error, submit } = useEditorSave<z.infer<typeof schema>>(async (value) => {
    const reason = value.reason.trim();
    if (roles) {
      await replaceRoles(userId, {
        roles: assignableRole.array().parse(value.roles),
        reason,
        expectedVersion: user.version,
      });
    } else {
      await replaceCities(userId, { cityCodes: value.cityCodes, reason });
    }
    onClose();
    await onSuccess(roles ? "账号角色已更新。" : "审核员动态分城已更新。");
  });
  const form = useEditorForm({
    defaultValues: {
      roles: (user.roles ?? []).filter((r) => r !== "GUEST").map(String),
      cityCodes: initialCities.filter((v) => cities.some((c) => c.value === v)),
      reason: "",
    },
    validators: { onSubmit: schema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);

  return (
    <EditorDialog
      title={roles ? "替换角色" : "替换动态分城"}
      busy={busy}
      error={error}
      onClose={onClose}
      onRefresh={onRefresh}
      onSave={() => form.handleSubmit()}
    >
      <Typography.Paragraph type="secondary" className="mb-0!">
        {roles
          ? "保存将替换全部角色。撤销审核员角色时，动态分城记录将一并清空，重新授予后须再次分配。"
          : "权限按静态配置与动态分城的并集生效。取消所有选择并保存，可撤回全部动态分城。"}
      </Typography.Paragraph>
      {!roles && unavailable.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`以下城市已停用，保存后将从授权中移除：${unavailable.join("、")}`}
        />
      )}
      <form.Field name={kind}>
        {(field) => {
          const issue = errorText(field.state.meta.errors);
          return (
            <Form.Item
              layout="vertical"
              label={roles ? "账号角色" : "已启用城市"}
              className="mb-0!"
              validateStatus={issue ? "error" : ""}
              {...(issue ? { help: issue } : {})}
            >
              <div className="grid gap-2">
                {options.map(({ value, label }, i) => {
                  const checked = field.state.value.includes(value);
                  const locked = roles && self && value === "ADMIN";
                  return (
                    <Checkbox
                      key={value}
                      id={`${id}-${i}`}
                      checked={checked}
                      aria-checked={checked}
                      disabled={locked}
                      aria-disabled={locked}
                      onChange={(event) => {
                        if (locked) return;
                        field.handleChange(
                          event.target.checked
                            ? [...field.state.value, value]
                            : field.state.value.filter((v) => v !== value),
                        );
                      }}
                    >
                      {label}
                    </Checkbox>
                  );
                })}
                {options.length === 0 && (
                  <Typography.Text type="secondary">暂时没有可分配的启用城市。</Typography.Text>
                )}
              </div>
            </Form.Item>
          );
        }}
      </form.Field>
      <form.AppField name="reason">
        {(f) => <f.TextControl label="操作理由" multiline />}
      </form.AppField>
    </EditorDialog>
  );
}
