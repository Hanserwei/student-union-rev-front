import { DownloadOutlined } from "@ant-design/icons";
import { ApiProblemError, isUnauthorizedError } from "@student-union/api-client";
import { App, Button, Space, Typography } from "antd";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { type AdminCsvExportRequest, exportAdminCsv } from "./export-csv";
import { TraceId } from "./trace-id";

/** 去除 `signal` 后的导出请求配置（由按钮内部统一托管取消信号）。 */
export type CsvExportButtonRequest = AdminCsvExportRequest extends infer R
  ? R extends AdminCsvExportRequest
    ? Omit<R, "signal">
    : never
  : never;

/** 统一管理端 CSV 导出按钮入参。 */
export interface CsvExportButtonProps {
  /** OpenAPI 强类型的导出端点、筛选参数与默认回退文件名。 */
  request: CsvExportButtonRequest;
  /** 按钮展示文案，默认「导出 CSV」。 */
  label?: string;
  /** 是否禁用导出按钮。 */
  disabled?: boolean;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function ExportFailureDetail({ error }: { error: unknown }): ReactElement {
  const isProblem = error instanceof ApiProblemError;
  const message = error instanceof Error ? error.message : "导出失败，请稍后重试。";
  const needsNarrowHint =
    isProblem &&
    error.status === 400 &&
    !message.includes("缩小筛选") &&
    !message.includes("筛选范围");
  const fieldErrors = isProblem && error.status < 500 ? error.fieldErrors : [];
  const traceId = isProblem ? error.traceId : undefined;
  const unauthorized = isUnauthorizedError(error);

  return (
    <Space orientation="vertical" size={4} className="w-full">
      <div>{message}</div>
      {needsNarrowHint && (
        <Typography.Text type="secondary" className="text-xs">
          请尝试缩小筛选范围（如时间区间、城市或关键词）后重新导出。
        </Typography.Text>
      )}
      {fieldErrors.map(({ field, message: fieldMessage }) => (
        <div key={`${field}-${fieldMessage}`} className="text-xs">
          {field} · {fieldMessage}
        </div>
      ))}
      {traceId && <TraceId value={traceId} />}
      {unauthorized && <Typography.Link href="/login">重新登录</Typography.Link>}
    </Space>
  );
}

/**
 * 统一管理端 CSV 安全导出按钮。
 *
 * 行为约定：
 * - 点击后展示加载态并防重复触发，组件卸载时自动中止在途请求；
 * - 下载触发成功后显示 `已开始下载导出文件` 轻提示；
 * - 下载失败（如 400 超出 10,000 行上限或 5xx 异常）展示中文错误提示与缩小筛选引导，
 *   并在存在 `traceId` 时附带一键复制编号。
 */
export function CsvExportButton({
  request,
  label = "导出 CSV",
  disabled = false,
}: CsvExportButtonProps): ReactElement {
  const { message, notification } = App.useApp();
  const [exporting, setExporting] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  async function handleExport(): Promise<void> {
    if (exporting || disabled) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setExporting(true);
    try {
      await exportAdminCsv({ ...request, signal: controller.signal } as AdminCsvExportRequest);
      message.success("已开始下载导出文件");
    } catch (error) {
      if (isAbortError(error)) return;
      const keepOpen =
        (error instanceof ApiProblemError && error.status >= 500) || isUnauthorizedError(error);
      notification.error({
        title: "导出 CSV 失败",
        description: <ExportFailureDetail error={error} />,
        duration: keepOpen ? 0 : 8,
      });
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      setExporting(false);
    }
  }

  return (
    <Button
      autoInsertSpace={false}
      icon={<DownloadOutlined aria-hidden="true" />}
      loading={exporting}
      disabled={disabled || exporting}
      onClick={() => void handleExport()}
    >
      {label}
    </Button>
  );
}
