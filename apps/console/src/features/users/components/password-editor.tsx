import { useStore } from "@tanstack/react-form";
import { Typography } from "antd";
import type { ReactElement } from "react";
import type { z } from "zod";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { resetPassword } from "../api/governance";
import { passwordForm } from "../schemas/governance";
import { PasswordField } from "./password-field";

interface Props {
  userId: string;
  version: number;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => Promise<void>;
}

export function PasswordEditor({
  userId,
  version,
  onClose,
  onRefresh,
  onSuccess,
}: Props): ReactElement {
  // 新口令只存在于当前表单；直接发送给管理客户端，避免驻留在 Mutation Cache。
  const { error, submit } = useEditorSave<z.infer<typeof passwordForm>>(async (value) => {
    const count = await resetPassword(userId, {
      newPassword: value.newPassword,
      expectedVersion: version,
      reason: value.reason.trim(),
    });
    onClose();
    await onSuccess(`密码已重置，实际吊销 ${count} 台设备的会话。`);
  });
  const form = useEditorForm({
    defaultValues: { newPassword: "", confirmation: "", reason: "" },
    validators: { onSubmit: passwordForm },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);

  return (
    <EditorDialog
      title="重置密码"
      busy={busy}
      error={error}
      onClose={onClose}
      onRefresh={onRefresh}
      onSave={() => form.handleSubmit()}
    >
      <Typography.Paragraph type="secondary" className="mb-0!">
        新密码至少 8 位，包含字母和数字，最多 72 字节。保存后将吊销该会员的全部设备会话。
      </Typography.Paragraph>
      <form.AppField name="newPassword">{() => <PasswordField label="新密码" />}</form.AppField>
      <form.AppField name="confirmation">
        {() => <PasswordField label="确认新密码" />}
      </form.AppField>
      <form.AppField name="reason">
        {(f) => <f.TextControl label="操作理由" multiline />}
      </form.AppField>
    </EditorDialog>
  );
}
