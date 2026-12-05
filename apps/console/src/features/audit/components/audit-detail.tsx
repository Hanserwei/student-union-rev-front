import { Button, Drawer, Typography } from "antd";
import { type ReactElement, useId } from "react";
import type { AuditRecord } from "../api/audit-logs";

function formatDetail(value: unknown): string {
  if (value === undefined) return "没有记录操作详情。";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

interface AuditDetailProps {
  record: AuditRecord | undefined;
  onClose: () => void;
}

export function AuditDetail({ record, onClose }: AuditDetailProps): ReactElement {
  const titleId = useId();

  return (
    <Drawer
      open={Boolean(record)}
      placement="right"
      size="large"
      destroyOnHidden
      title={<span id={titleId}>审计详情</span>}
      aria-labelledby={titleId}
      closable={false}
      extra={
        <Button size="small" autoInsertSpace={false} onClick={onClose}>
          关闭
        </Button>
      }
      onClose={onClose}
    >
      {record && (
        <div className="grid min-w-0 gap-3">
          <Typography.Text type="secondary" className="wrap-anywhere text-sm">
            {record.module ?? "未知模块"} / {record.action ?? "未知动作"} ·{" "}
            {record.targetId ?? "未记录目标"}
          </Typography.Text>
          {/* 以纯文本节点渲染详情内容（含旧版非 JSON 文本），严禁使用 dangerouslySetInnerHTML。 */}
          <pre className="m-0 min-w-0 overflow-auto rounded-lg bg-[var(--ant-color-fill-quaternary)] p-3 font-mono text-sm whitespace-pre-wrap wrap-anywhere">
            {formatDetail(record.detailJson)}
          </pre>
        </div>
      )}
    </Drawer>
  );
}
