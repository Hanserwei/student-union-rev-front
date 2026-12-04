import { roleLabels } from "@student-union/domain";
import { Checkbox, FieldError } from "@student-union/ui";
import { useStore } from "@tanstack/react-form";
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
      if (roles && v.roles.length === 0)
        ctx.addIssue({ code: "custom", path: ["roles"], message: "至少选择一个角色" });
      if (roles && self && !v.roles.includes("ADMIN"))
        ctx.addIssue({
          code: "custom",
          path: ["roles"],
          message: "当前登录账号必须保留管理员角色",
        });
    });
  const { error, submit } = useEditorSave<z.infer<typeof schema>>(async (value) => {
    const reason = value.reason.trim();
    if (roles)
      await replaceRoles(userId, {
        roles: assignableRole.array().parse(value.roles),
        reason,
        expectedVersion: user.version,
      });
    else await replaceCities(userId, { cityCodes: value.cityCodes, reason });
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
      <p className="text-sm text-muted-foreground">
        {roles
          ? "保存将替换全部角色。撤销审核员角色时，动态分城记录将一并清空，重新授予后须再次分配。"
          : "权限按静态配置与动态分城的并集生效。取消所有选择并保存，可撤回全部动态分城。"}
      </p>
      {!roles && unavailable.length > 0 && (
        <p className="text-sm">以下城市已停用，保存后将从授权中移除：{unavailable.join("、")}</p>
      )}
      <form.Field name={kind}>
        {(field) => (
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-sm font-medium">
              {roles ? "账号角色" : "已启用城市"}
            </legend>
            {options.map(({ value, label }, i) => (
              <label
                htmlFor={`${id}-${i}`}
                key={value}
                className="flex min-h-11 items-center gap-2 text-sm md:min-h-8"
              >
                <Checkbox
                  id={`${id}-${i}`}
                  checked={field.state.value.includes(value)}
                  disabled={roles && self && value === "ADMIN"}
                  onCheckedChange={(checked) =>
                    field.handleChange(
                      checked
                        ? [...field.state.value, value]
                        : field.state.value.filter((v) => v !== value),
                    )
                  }
                />
                {label}
              </label>
            ))}
            {options.length === 0 && (
              <p className="text-sm text-muted-foreground">暂时没有可分配的启用城市。</p>
            )}
            <FieldError>{errorText(field.state.meta.errors)}</FieldError>
          </fieldset>
        )}
      </form.Field>
      <form.AppField name="reason">
        {(f) => <f.TextControl label="操作理由" multiline />}
      </form.AppField>
    </EditorDialog>
  );
}
