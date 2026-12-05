import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError, isForbiddenError, isUnauthorizedError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { Alert, Button, Modal, Typography } from "antd";
import { type ReactElement, useRef, useState } from "react";
import type { z } from "zod";
import { useEditorForm } from "../../../../lib/forms/editor-form";
import { useEditorSave } from "../../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../../lib/problem-notice";
import { postAdjustment, type Receipt } from "../api/account";
import { adjustmentForm } from "../schema";

interface AdjustmentDialogProps {
  userId: string;
  onClose: () => void;
  onNew: () => void;
  onDenied: (destination: "/forbidden" | "/login") => Promise<void>;
  onReceipt: (receipt: Receipt) => void;
}
const defaults: z.input<typeof adjustmentForm> = {
  kind: "POINTS",
  direction: "CREDIT",
  amount: "",
  reason: "",
};

function postingIdentity({ kind, direction, amount }: typeof defaults): string {
  // 会员由路由固定。服务端仅按账本、方向与数额辨认该会员的一笔资金指令。
  return JSON.stringify([kind, direction, amount]);
}

export function AdjustmentDialog({
  userId,
  onClose,
  onNew,
  onDenied,
  onReceipt,
}: AdjustmentDialogProps): ReactElement {
  const [key, setKey] = useState<string>(() => crypto.randomUUID());
  const sent = useRef(new Map<string, string>());
  const [replaying, setReplaying] = useState(false);
  const [lastSentKey, setLastSentKey] = useState<string>();
  const { error, submit } = useEditorSave<typeof defaults>(async (values) => {
    const fields = adjustmentForm.parse(values);
    sent.current.set(postingIdentity(fields), key);
    setLastSentKey(key);
    setReplaying(true);
    try {
      onReceipt(await postAdjustment(userId, { ...fields, idempotencyKey: key }));
    } catch (failure) {
      if (isUnauthorizedError(failure)) return onDenied("/login");
      if (isForbiddenError(failure)) return onDenied("/forbidden");
      throw failure;
    }
  });
  const form = useEditorForm({
    defaultValues: defaults,
    validators: { onSubmit: adjustmentForm },
    listeners: {
      onChange: ({ formApi }) => {
        if (!sent.current.size) return;
        // 回执丢失后改回原数额，仍应找回原键。仅修改理由不会新增一笔分录。
        const previousKey = sent.current.get(postingIdentity(formApi.state.values));
        setReplaying(Boolean(previousKey));
        if (previousKey) setKey(previousKey);
        else if ([...sent.current.values()].includes(key)) setKey(crypto.randomUUID());
      },
    },
    onSubmit: submit,
  });
  const previousAttempt = key === lastSentKey;
  const busy = useStore(form.store, (s) => s.isSubmitting);

  return (
    <Modal
      open
      title="人工调账"
      width={540}
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <Typography.Paragraph type="secondary" className="mb-3! break-all">
        目标会员 {userId}
      </Typography.Paragraph>
      <form
        noValidate
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void form.handleSubmit();
        }}
      >
        <fieldset disabled={busy} className="m-0 grid gap-3 border-0 p-0">
          <div className="grid grid-cols-2 gap-3">
            <form.AppField name="kind">
              {(f) => (
                <f.SelectControl
                  label="账本"
                  options={[
                    { value: "POINTS", label: "积分" },
                    { value: "REPUTATION", label: "信誉" },
                  ]}
                />
              )}
            </form.AppField>
            <form.AppField name="direction">
              {(f) => (
                <f.SelectControl
                  label="方向"
                  options={[
                    { value: "CREDIT", label: "调增" },
                    { value: "DEBIT", label: "调减" },
                  ]}
                />
              )}
            </form.AppField>
          </div>
          <form.Subscribe selector={(s) => s.values.kind}>
            {(kind) => (
              <Typography.Text type="secondary" className="text-xs">
                {kind === "POINTS"
                  ? "积分调减仅扣可用余额，冻结额保持原值。"
                  : "人工调整信誉不会触发里程碑积分奖励。"}
              </Typography.Text>
            )}
          </form.Subscribe>
          <form.AppField name="amount">
            {(f) => <f.TextControl label="调账数额" type="number" step={1} />}
          </form.AppField>
          <form.AppField name="reason">
            {(f) => <f.TextControl label="操作理由" multiline />}
          </form.AppField>
          <Typography.Text type="secondary" className="text-xs">
            请填写 1–500 字。理由含凭据或联系方式等敏感内容时，服务端将整条隐去。
          </Typography.Text>
        </fieldset>
        {/* 幂等键必须在失败重试期间保持稳定，通过 label 显式关联 output 供操作员核对与无障碍读取。 */}
        <label className="grid gap-1 rounded-md bg-[var(--ant-color-fill-quaternary)] px-3 py-2 text-xs text-[var(--ant-color-text-secondary)]">
          幂等键
          <output aria-label="幂等键" className="break-all font-mono text-[var(--ant-color-text)]">
            {key}
          </output>
        </label>
        {lastSentKey && !replaying && (
          <Alert
            type="info"
            showIcon
            title="已更改资金指令。请先核对上一笔流水，再确认这笔调账。"
          />
        )}
        {previousAttempt && <ProblemNotice error={error} />}
        {previousAttempt && isConflictError(error) && (
          <Typography.Paragraph className="mb-0! text-sm">
            如该键已用于另一笔调账，请先核对流水，再新建一笔调账。
          </Typography.Paragraph>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          {Boolean(error) && (
            <Button
              type="text"
              htmlType="button"
              autoInsertSpace={false}
              disabled={busy}
              onClick={onNew}
            >
              新建一笔调账
            </Button>
          )}
          <Button htmlType="button" autoInsertSpace={false} disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={busy}
          >
            {busy ? "提交中…" : replaying ? "重试调账" : "确认调账"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
