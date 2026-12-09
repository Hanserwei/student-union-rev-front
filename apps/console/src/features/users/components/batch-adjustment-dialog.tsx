import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Alert, Button, Modal, Tag, Typography } from "antd";
import { type ReactElement, useEffect, useEffectEvent, useRef, useState } from "react";
import type { BatchOperationResult } from "../../../lib/batch";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { batchAdjustAccounts, type UserBatchRow } from "../api/batch";
import {
  type BatchAdjustmentFormInput,
  batchAdjustmentForm,
  batchAdjustmentSignature,
  generateBatchIdempotencyKey,
  MAX_USER_BATCH,
} from "../schemas/batch";

/** 批量人工调账弹窗入参。 */
export interface BatchAdjustmentDialogProps {
  /** 本次勾选的目标会员清单（最多 100 人）。 */
  rows: readonly UserBatchRow[];
  /** 关闭弹窗回调。 */
  onClose: () => void;
  /** 批量提交完成后交由父组件刷新会员列表/统计并展示回执弹窗。 */
  onCompleted: (result: BatchOperationResult) => Promise<void>;
}

const defaults: BatchAdjustmentFormInput = {
  kind: "POINTS",
  direction: "CREDIT",
  amount: "",
  reason: "",
};

function memberPreviewLabel(row: UserBatchRow): string {
  const name = row.displayName ?? row.username;
  if (name && row.username && name !== row.username) return `${name} (@${row.username})`;
  return name ?? row.userId ?? "未知会员";
}

/**
 * 会员列表批量积分/信誉人工调账弹窗。
 *
 * Why: 批量调账属于不可逆资金/信誉操作，弹窗内自动生成 32 位无横杠 `batchIdempotencyKey`
 * （满足后端 1–40 字符校验），并在网络超时或断网重试期间严格保持同一个幂等键，防止重复记账；
 * 仅当用户主动修改调账参数（账本、方向、金额、目标会员集合）或关闭重新打开弹窗时才更换新键。
 */
export function BatchAdjustmentDialog({
  rows,
  onClose,
  onCompleted,
}: BatchAdjustmentDialogProps): ReactElement {
  const targetUserIds = rows.flatMap((row) => (row.userId ? [row.userId] : []));
  const initialSignature = batchAdjustmentSignature(defaults, targetUserIds);

  // 记录当前参数签名与对应批次幂等键；重开弹窗时组件重新挂载自动换新键。
  const [keyState, setKeyState] = useState<{ signature: string; key: string }>(() => ({
    signature: initialSignature,
    key: generateBatchIdempotencyKey(),
  }));
  // Why: 缓存已向服务端发出的「资金参数签名 -> 幂等键」映射；网络异常后若改回原资金参数，
  // 仍能找回原键，避免首请求其实已在服务端落账却因换键触发二次记账。
  const sentKeysRef = useRef(new Map<string, string>());
  const [lastSentKey, setLastSentKey] = useState<string>();
  const [replaying, setReplaying] = useState(false);

  function syncIdempotencyKey(values: BatchAdjustmentFormInput): string {
    const nextSignature = batchAdjustmentSignature(values, targetUserIds);
    if (nextSignature === keyState.signature) return keyState.key;

    const existingSentKey = sentKeysRef.current.get(nextSignature);
    const nextKey = existingSentKey ?? generateBatchIdempotencyKey();
    setKeyState({ signature: nextSignature, key: nextKey });
    setReplaying(Boolean(existingSentKey));
    return nextKey;
  }

  const { error, submit } = useEditorSave<BatchAdjustmentFormInput>(async (values) => {
    const parsed = batchAdjustmentForm.parse(values);
    const signature = batchAdjustmentSignature(parsed, targetUserIds);
    const activeKey =
      signature === keyState.signature
        ? keyState.key
        : (sentKeysRef.current.get(signature) ?? generateBatchIdempotencyKey());
    if (signature !== keyState.signature) {
      setKeyState({ signature, key: activeKey });
    }
    sentKeysRef.current.set(signature, activeKey);
    setLastSentKey(activeKey);
    setReplaying(true);

    const result = await batchAdjustAccounts({
      userIds: targetUserIds,
      kind: parsed.kind,
      direction: parsed.direction,
      amount: parsed.amount,
      reason: parsed.reason,
      batchIdempotencyKey: activeKey,
    });
    onClose();
    await onCompleted(result);
  });

  const form = useEditorForm({
    defaultValues: defaults,
    validators: { onSubmit: batchAdjustmentForm },
    listeners: {
      onChange: ({ formApi }) => {
        syncIdempotencyKey(formApi.state.values);
      },
    },
    onSubmit: submit,
  });

  const busy = useStore(form.store, (state) => state.isSubmitting);
  const targetIdsKey = [...targetUserIds].sort().join(",");
  const syncForTargetChange = useEffectEvent(() => {
    syncIdempotencyKey(form.state.values);
  });
  useEffect(() => {
    // 若外部动态变更目标会员集合，同步重算签名并生成新的批次幂等键。
    void targetIdsKey;
    syncForTargetChange();
  }, [targetIdsKey]);
  const currentKey = keyState.key;
  const isPreviousAttempt = currentKey === lastSentKey;
  const exceedsLimit = targetUserIds.length > MAX_USER_BATCH;

  return (
    <Modal
      open
      width={600}
      title="批量人工调账"
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <form
        noValidate
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && !exceedsLimit) void form.handleSubmit();
        }}
      >
        <div className="grid gap-2 rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <Typography.Text strong>
              目标会员清单（共 {targetUserIds.length} / {MAX_USER_BATCH} 人）
            </Typography.Text>
            <Typography.Text type="secondary">将按同一指令逐人入账</Typography.Text>
          </div>
          <section
            aria-label="已选会员预览"
            className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto"
          >
            {rows.map((row) => (
              <Tag key={row.userId ?? row.username} variant="filled" className="m-0!">
                <span>{memberPreviewLabel(row)}</span>
              </Tag>
            ))}
          </section>
        </div>
        {exceedsLimit && (
          <Alert
            type="error"
            showIcon
            title={`单次批量调账最多支持 ${MAX_USER_BATCH} 名会员，当前已选 ${targetUserIds.length} 人。`}
          />
        )}
        <fieldset disabled={busy} className="m-0 grid gap-3 border-0 p-0">
          <div className="grid grid-cols-2 gap-3">
            <form.AppField name="kind">
              {(field) => (
                <field.SelectControl
                  label="账本类型"
                  options={[
                    { value: "POINTS", label: "积分" },
                    { value: "REPUTATION", label: "信誉" },
                  ]}
                />
              )}
            </form.AppField>
            <form.AppField name="direction">
              {(field) => (
                <field.SelectControl
                  label="调账方向"
                  options={[
                    { value: "CREDIT", label: "增加" },
                    { value: "DEBIT", label: "扣减" },
                  ]}
                />
              )}
            </form.AppField>
          </div>
          <form.Subscribe selector={(state) => state.values.kind}>
            {(kind) => (
              <Typography.Text type="secondary" className="text-xs">
                {kind === "POINTS"
                  ? "积分扣减仅扣除可用余额，冻结积分保持不变；余额不足的会员将在结果明细中返回失败原因。"
                  : "人工调整信誉不会自动触发里程碑积分奖励。"}
              </Typography.Text>
            )}
          </form.Subscribe>
          <form.AppField name="amount">
            {(field) => <field.TextControl label="调账金额" type="number" step={1} />}
          </form.AppField>
          <form.AppField name="reason">
            {(field) => <field.TextControl label="操作理由" multiline />}
          </form.AppField>
          <Typography.Text type="secondary" className="text-xs">
            请填写 1–500 字操作理由。如含凭据或联系方式等敏感内容，服务端将整条脱敏处理。
          </Typography.Text>
        </fieldset>
        {/* 批次幂等键在网络失败重试期间保持不变，供操作员核对与无障碍读取。 */}
        <label className="grid gap-1 rounded-md bg-[var(--ant-color-fill-quaternary)] px-3 py-2 text-xs text-[var(--ant-color-text-secondary)]">
          批次幂等键
          <output
            aria-label="批次幂等键"
            className="break-all font-mono text-[var(--ant-color-text)]"
          >
            {currentKey}
          </output>
        </label>
        {lastSentKey && !replaying && (
          <Alert
            type="info"
            showIcon
            title="已修改调账参数并生成新的批次幂等键。若上一批次可能已入账，请先核对会员流水后再确认提交。"
          />
        )}
        {isPreviousAttempt && <ProblemNotice error={error} />}
        {isPreviousAttempt && isConflictError(error) && (
          <Typography.Paragraph className="mb-0! text-sm">
            该批次幂等键已用于其他调账指令。请先核对会员流水，或关闭并重新打开弹窗发起新批次。
          </Typography.Paragraph>
        )}
        <div className="flex justify-end gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          <Button htmlType="button" autoInsertSpace={false} disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={busy || exceedsLimit}
          >
            {busy ? "提交中…" : replaying ? "重试批量调账" : "确认批量调账"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
