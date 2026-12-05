import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Alert, Descriptions } from "antd";
import { type ReactElement, useState } from "react";
import { EditorDialog } from "../../../lib/forms/editor-dialog";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { saveTask, type Task } from "../api/config";
import { type TaskForm, taskSchema } from "../schemas/config";

interface Props {
  existing?: { id: string; row: Task };
  onClose: () => void;
  onSaved: () => Promise<void>;
  onRefresh?: () => Promise<void>;
}

export function TaskEditor({ existing, onClose, onSaved, onRefresh }: Props): ReactElement {
  // 即使列表后台重取，也只提交编辑开始时读取的配置版本。
  const [snapshot] = useState(existing);
  const row = snapshot?.row;
  const { submit, error } = useEditorSave<TaskForm>(async (v) => {
    await saveTask(v, snapshot && { id: snapshot.id, version: snapshot.row.version });
    await onSaved();
  });
  const form = useEditorForm({
    defaultValues: {
      code: row?.code ?? "",
      title: row?.title ?? "",
      description: row?.description ?? "",
      enabled: row?.enabled ?? true,
      targetValue: String(row?.targetValue ?? 1),
      rewardPoints: String(row?.rewardPoints ?? 0),
      rewardReputation: String(row?.rewardReputation ?? 0),
      sortOrder: String(row?.sortOrder ?? 0),
    },
    validators: { onSubmit: taskSchema },
    onSubmit: submit,
  });
  const busy = useStore(form.store, (s) => s.isSubmitting);

  return (
    <EditorDialog
      title={row ? "编辑任务规则" : "新建任务"}
      busy={busy}
      error={error}
      onSave={() => form.handleSubmit()}
      onClose={onClose}
      onRefresh={onRefresh}
    >
      {row && (
        <Descriptions
          size="small"
          column={2}
          className="tabular-nums"
          items={[
            { key: "version", label: "版本", children: row.version },
            { key: "claimedCount", label: "已领取", children: `${row.claimedCount} 人` },
          ]}
        />
      )}
      {isConflictError(error) && (
        <Alert
          type="warning"
          showIcon
          title={
            row
              ? "请核对编码是否重复，并重新加载最新版本。"
              : "任务编码已被占用，请修改编码后保存。"
          }
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <form.AppField name="code">{(f) => <f.TextControl label="任务编码" />}</form.AppField>
        <form.AppField name="title">{(f) => <f.TextControl label="任务名称" />}</form.AppField>
        <form.AppField name="targetValue">
          {(f) => <f.TextControl label="目标值" type="number" />}
        </form.AppField>
        <form.AppField name="sortOrder">{(f) => <f.TextControl label="排序" />}</form.AppField>
        <form.AppField name="rewardPoints">
          {(f) => <f.TextControl label="积分奖励" type="number" />}
        </form.AppField>
        <form.AppField name="rewardReputation">
          {(f) => <f.TextControl label="信誉奖励" type="number" />}
        </form.AppField>
      </div>
      <form.AppField name="description">
        {(f) => <f.TextControl label="任务说明" multiline />}
      </form.AppField>
      <form.AppField name="enabled">{(f) => <f.ToggleControl label="启用任务" />}</form.AppField>
    </EditorDialog>
  );
}
