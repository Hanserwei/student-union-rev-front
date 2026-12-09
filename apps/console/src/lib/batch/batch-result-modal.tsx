import type { components } from "@student-union/api-client";
import type { TableColumnsType } from "antd";
import { Alert, App, Button, Card, Col, Modal, Row, Statistic, Table, Tag } from "antd";
import { type ReactElement, useEffect, useEffectEvent, useRef } from "react";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type BatchItemResult = components["schemas"]["BatchItemResult"];
type BatchErrorCode = NonNullable<BatchItemResult["errorCode"]>;

const ERROR_CODE_META: Record<BatchErrorCode, { label: string; color: string }> = {
  CONFLICT: { label: "冲突", color: "warning" },
  RESOURCE_NOT_FOUND: { label: "不存在", color: "default" },
  FORBIDDEN: { label: "无权限", color: "error" },
  BUSINESS_ERROR: { label: "业务限制", color: "orange" },
  VALIDATION_FAILED: { label: "参数无效", color: "error" },
  INVALID_CITY_CODE: { label: "城市不符", color: "error" },
  AUTHENTICATION_REQUIRED: { label: "未登录", color: "error" },
  REQUEST_REJECTED: { label: "请求被拒", color: "error" },
  CONTENT_TOO_LARGE: { label: "内容超限", color: "error" },
  RATE_LIMITED: { label: "触发限流", color: "warning" },
  SERVICE_UNAVAILABLE: { label: "服务不可用", color: "error" },
  INTERNAL_ERROR: { label: "系统异常", color: "error" },
};

/** 批量执行结果弹窗入参。 */
export interface BatchResultModalProps {
  /** 本次批量操作名称（如「批量发布公告」「批量驳回报告」）。 */
  actionLabel: string;
  /** 后端返回的 `BatchOperationResult`；为 null 时不渲染。 */
  result: BatchOperationResult | null;
  /** 将记录 ID 映射为业务可读名称，避免结果明细只展示裸 UUID。 */
  resolveLabel: (id: string) => string;
  /** 关闭结果弹窗或完成全成功提示后的回调。 */
  onClose: () => void;
  /** 可选的一键刷新列表回调，在存在失败项时供关闭后主动重新拉取最新数据。 */
  onRefresh?: () => void;
}

function errorTagMeta(code: BatchItemResult["errorCode"]): { label: string; color: string } {
  if (!code) return { label: "执行失败", color: "error" };
  return ERROR_CODE_META[code] ?? { label: code, color: "error" };
}

/**
 * 统一渲染后端 `BatchOperationResult`：
 * - 全部成功（`failedCount === 0`）直接弹出成功轻提示，不打断当前工作流；
 * - 部分成功或全部失败时打开结果明细弹窗，展示统计与失败项原因，并支持关闭后一键刷新列表。
 */
export function BatchResultModal({
  actionLabel,
  result,
  resolveLabel,
  onClose,
  onRefresh,
}: BatchResultModalProps): ReactElement | null {
  const { message } = App.useApp();
  const notifiedRef = useRef<BatchOperationResult | null>(null);
  const notifyAllSucceeded = useEffectEvent((done: BatchOperationResult) => {
    message.success(`已${actionLabel}，共成功 ${done.succeededCount} 项`);
    onClose();
  });

  useEffect(() => {
    // 全部成功无需模态框打断，按结果对象引用去重，防止严格模式下重复触发轻提示。
    if (result && result.failedCount === 0 && notifiedRef.current !== result) {
      notifiedRef.current = result;
      notifyAllSucceeded(result);
    }
  }, [result]);

  if (!result || result.failedCount === 0) return null;

  const failedItems = result.items.filter((item) => item.status === "FAILED");
  const allFailed = result.succeededCount === 0;

  const columns: TableColumnsType<BatchItemResult> = [
    {
      key: "target",
      title: "对象",
      width: 220,
      render: (_value, item) => (
        <span className="line-clamp-2 font-medium">{resolveLabel(item.id)}</span>
      ),
    },
    {
      key: "errorCode",
      title: "错误类型",
      width: 112,
      render: (_value, item) => {
        const meta = errorTagMeta(item.errorCode);
        return (
          <Tag variant="filled" color={meta.color} className="m-0!">
            {meta.label}
          </Tag>
        );
      },
    },
    {
      key: "detail",
      title: "失败原因",
      render: (_value, item) => item.detail || "操作未完成，请刷新后重试。",
    },
  ];

  return (
    <Modal
      open
      width={680}
      title={`${actionLabel}结果`}
      destroyOnHidden
      mask={{ closable: false }}
      onCancel={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button autoInsertSpace={false} onClick={onClose}>
            关闭
          </Button>
          {onRefresh && (
            <Button
              type="primary"
              autoInsertSpace={false}
              onClick={() => {
                onClose();
                onRefresh();
              }}
            >
              关闭并刷新列表
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-3">
        <Alert
          type={allFailed ? "error" : "warning"}
          showIcon
          title={
            allFailed
              ? `全部 ${result.failedCount} 项执行失败，请根据原因处理后重试。`
              : `部分操作成功：成功 ${result.succeededCount} 项，失败 ${result.failedCount} 项。列表中已保留失败项勾选。`
          }
        />
        <Row gutter={[12, 12]}>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="总计"
                value={result.totalCount}
                classNames={{ content: "tabular-nums" }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="成功"
                value={result.succeededCount}
                classNames={{ content: "tabular-nums text-[var(--ant-color-success)]" }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic
                title="失败"
                value={result.failedCount}
                classNames={{ content: "tabular-nums text-[var(--ant-color-error)]" }}
              />
            </Card>
          </Col>
        </Row>
        <Table<BatchItemResult>
          size="small"
          rowKey="id"
          columns={columns}
          dataSource={failedItems}
          pagination={false}
          scroll={{ y: 280 }}
        />
      </div>
    </Modal>
  );
}
