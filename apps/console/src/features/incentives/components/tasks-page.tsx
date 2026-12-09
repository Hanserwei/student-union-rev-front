import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Space, Tag, Tooltip, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { type BatchOperationResult, BatchResultModal, useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { toOrderItems } from "../../../lib/order-list";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { RowActions } from "../../../lib/row-actions";
import {
  configKey,
  deleteTask,
  reorderTasks,
  setTaskStatus,
  type Task,
  tasksOptions,
} from "../api/config";
import { MAX_TASK_BATCH } from "../schemas/batch";
import { ConfirmAction } from "./confirm-action";
import { TaskBatchActions } from "./task-batch-actions";
import { TaskBatchProgressDialog } from "./task-batch-progress-dialog";
import { TaskDetailDialog } from "./task-detail-dialog";
import { TaskEditor } from "./task-editor";
import { TaskProgressDialog } from "./task-progress-dialog";

type Selection =
  | { kind: "new" }
  | { kind: "edit" | "status" | "progress" | "batch-progress" | "delete"; id: string; task: Task };

interface ProgressFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

export function TasksPage(): ReactElement {
  const list = useQuery(tasksOptions);
  const client = useQueryClient();
  const { message } = App.useApp();
  const [selection, setSelection] = useState<Selection>();
  const [reordering, setReordering] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [progressFeedback, setProgressFeedback] = useState<ProgressFeedback | null>(null);
  const rows = list.data ?? [];
  const tableSelection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey: "tasks",
  });
  const reorderableTasks = rows.filter((t): t is Task & { id: string } => Boolean(t.id));
  const close = () => setSelection(undefined);
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: configKey });
    close();
  };
  const select = (
    kind: "edit" | "status" | "progress" | "batch-progress" | "delete",
    task: Task,
  ) => {
    if (task.id) setSelection({ kind, id: task.id, task });
  };

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex items-center justify-between">
        <Typography.Title level={3} className="m-0!">
          任务规则
        </Typography.Title>
        <Space size="small">
          {reorderableTasks.length < 2 ? (
            <Tooltip title="至少需要 2 条任务规则才可调整排序">
              <span className="inline-block">
                <Button
                  autoInsertSpace={false}
                  icon={<OrderedListOutlined aria-hidden="true" />}
                  disabled
                >
                  调整排序
                </Button>
              </span>
            </Tooltip>
          ) : (
            <Button
              autoInsertSpace={false}
              icon={<OrderedListOutlined aria-hidden="true" />}
              onClick={() => setReordering(true)}
            >
              调整排序
            </Button>
          )}
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setSelection({ kind: "new" })}
          >
            新建任务
          </Button>
        </Space>
      </header>
      {receipt && <Alert role="status" type="success" showIcon title={receipt} />}
      <TaskBatchActions selection={tableSelection} />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id ?? r.code ?? r.sortOrder}
        selection={{
          selectedKeys: tableSelection.selectedKeys,
          onChange: tableSelection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !row.id }),
          maxSelection: MAX_TASK_BATCH,
        }}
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
          { header: "排序", cell: (r) => <span className="tabular-nums">{r.sortOrder}</span> },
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
                <RowActions
                  label={r.title ?? "任务"}
                  disabled={!r.id}
                  items={[
                    { label: "编辑", onClick: () => select("edit", r) },
                    { label: "同步进度", onClick: () => select("progress", r) },
                    { label: "批量同步进度", onClick: () => select("batch-progress", r) },
                    {
                      label: r.enabled ? "停用" : "启用",
                      destructive: r.enabled,
                      onClick: () => select("status", r),
                    },
                    {
                      label: "删除",
                      destructive: true,
                      separatorBefore: true,
                      disabled: Boolean(deleteDisabledReason),
                      ...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {}),
                      onClick: () => select("delete", r),
                    },
                  ]}
                />
              );
            },
          },
        ]}
      />
      {reordering && (
        <ReorderDialog
          title="调整任务排序"
          description="拖拽或使用快捷按钮调整任务规则展示顺序，保存后按从上到下生成连续序号。"
          items={reorderableTasks.map((t) => ({
            key: t.id,
            title: t.title ?? t.code ?? t.id,
            subtitle: t.code,
            badge: (
              <Tag variant="filled" color={t.enabled ? "success" : "default"} className="m-0!">
                {t.enabled ? "已启用" : "已停用"}
              </Tag>
            ),
            currentOrder: t.sortOrder,
            version: t.version,
          }))}
          loading={list.isPending}
          loadError={list.error}
          onReload={async () => {
            await list.refetch({ throwOnError: true });
          }}
          onSave={async (ordered) => {
            await reorderTasks(toOrderItems(ordered));
            await client.invalidateQueries({ queryKey: configKey });
          }}
          onClose={() => setReordering(false)}
        />
      )}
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
      {selection?.kind === "batch-progress" && (
        <TaskBatchProgressDialog
          taskId={selection.id}
          title={selection.task.title ?? selection.id}
          targetValue={selection.task.targetValue}
          onClose={close}
          onCompleted={async (result, labels) => {
            setProgressFeedback({
              actionLabel: `批量同步「${selection.task.title ?? selection.id}」进度`,
              result,
              labels,
            });
            await client.invalidateQueries({ queryKey: configKey });
          }}
        />
      )}
      <BatchResultModal
        actionLabel={progressFeedback?.actionLabel ?? ""}
        result={progressFeedback?.result ?? null}
        resolveLabel={(id) => progressFeedback?.labels.get(id) ?? id}
        onClose={() => setProgressFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
      />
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
