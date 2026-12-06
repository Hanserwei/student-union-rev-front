import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { configKey, deleteTask, setTaskStatus, type Task, tasksOptions } from "../api/config";
import { ConfirmAction } from "./confirm-action";
import { TaskDetailDialog } from "./task-detail-dialog";
import { TaskEditor } from "./task-editor";
import { TaskProgressDialog } from "./task-progress-dialog";

type Selection =
  | { kind: "new" }
  | { kind: "edit" | "status" | "progress" | "delete"; id: string; task: Task };

export function TasksPage(): ReactElement {
  const list = useQuery(tasksOptions);
  const client = useQueryClient();
  const { message } = App.useApp();
  const [selection, setSelection] = useState<Selection>();
  const [receipt, setReceipt] = useState("");
  const close = () => setSelection(undefined);
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: configKey });
    close();
  };
  const select = (kind: "edit" | "status" | "progress" | "delete", task: Task) => {
    if (task.id) setSelection({ kind, id: task.id, task });
  };

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex items-center justify-between">
        <Typography.Title level={3} className="m-0!">
          任务规则
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => setSelection({ kind: "new" })}
        >
          新建任务
        </Button>
      </header>
      {receipt && <Alert role="status" type="success" showIcon title={receipt} />}
      <DataTable
        rows={list.data ?? []}
        rowKey={(r) => r.id ?? r.code ?? r.sortOrder}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyText="尚未配置任务规则"
        columns={[
          {
            header: "任务",
            cell: (r) => (
              <div className="grid">
                <strong>{r.title}</strong>
                <Typography.Text type="secondary" className="font-mono text-xs">
                  {r.code}
                </Typography.Text>
              </div>
            ),
          },
          { header: "目标值", cell: (r) => r.targetValue },
          { header: "积分奖励", cell: (r) => r.rewardPoints },
          { header: "信誉奖励", cell: (r) => r.rewardReputation },
          { header: "已领取人数", cell: (r) => r.claimedCount },
          {
            header: "状态",
            cell: (r) => (
              <Tag variant="filled" color={r.enabled ? "success" : "default"} className="m-0!">
                {r.enabled ? "已启用" : "已停用"}
              </Tag>
            ),
          },
          {
            header: "操作",
            cell: (r) => {
              const deleteDisabledReason = r.enabled
                ? "请先停用后再删除"
                : r.claimedCount > 0
                  ? `已有 ${r.claimedCount} 名会员领取过该任务，无法删除`
                  : undefined;
              return (
                <Space size={4}>
                  <Button
                    size="small"
                    autoInsertSpace={false}
                    disabled={!r.id}
                    onClick={() => select("edit", r)}
                  >
                    编辑
                  </Button>
                  <RowActions
                    label={r.title ?? "任务"}
                    disabled={!r.id}
                    items={[
                      { label: "同步会员任务进度", onClick: () => select("progress", r) },
                      {
                        label: r.enabled ? "停用" : "启用",
                        destructive: r.enabled,
                        separatorBefore: true,
                        onClick: () => select("status", r),
                      },
                      {
                        label: "删除任务",
                        destructive: true,
                        separatorBefore: true,
                        disabled: Boolean(deleteDisabledReason),
                        ...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {}),
                        onClick: () => select("delete", r),
                      },
                    ]}
                  />
                </Space>
              );
            },
          },
        ]}
      />
      {selection?.kind === "new" && <TaskEditor onClose={close} onSaved={refresh} />}
      {selection?.kind === "edit" && (
        <TaskDetailDialog id={selection.id} onClose={close} onSaved={refresh} />
      )}
      {selection?.kind === "progress" && (
        <TaskProgressDialog
          taskId={selection.id}
          title={selection.task.title ?? selection.id}
          targetValue={selection.task.targetValue}
          onClose={close}
          onSaved={() => {
            setReceipt(`已提交「${selection.task.title ?? selection.id}」会员累计进度。`);
            close();
          }}
        />
      )}
      {selection?.kind === "status" && (
        <ConfirmAction
          title={selection.task.enabled ? "停用任务" : "启用任务"}
          confirm={selection.task.enabled ? "确认停用" : "确认启用"}
          description={`《${selection.task.title ?? selection.id}》。${selection.task.enabled ? "停用后会员将无法继续领取。" : "启用后会员可按规则领取奖励。"}`}
          onClose={close}
          onRefresh={refresh}
          onConfirm={async () => {
            await setTaskStatus(selection.id, selection.task.version, !selection.task.enabled);
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      {selection?.kind === "delete" && (
        <ReasonDialog
          title="删除任务"
          description={`即将永久删除任务规则「${selection.task.title ?? selection.task.code}」（${selection.task.code}）。若已有任意会员存在进度记录将被服务端拒绝，删除后不可恢复。`}
          onDismiss={close}
          onRefresh={() => void refresh()}
          onConfirm={async (reason) => {
            await deleteTask(selection.id, selection.task.version, reason);
            message.success("已删除任务规则");
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
    </section>
  );
}
