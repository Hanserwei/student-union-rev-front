import {
  CloudDownloadOutlined,
  DownloadOutlined,
  DownOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { ApiProblemError, isUnauthorizedError } from "@student-union/api-client";
import { QueryClientContext } from "@tanstack/react-query";
import { App, Button, Dropdown, type MenuProps, Space } from "antd";
import { type ReactElement, useContext, useEffect, useId, useRef, useState } from "react";
import {
  submitTransferExport,
  type TransferExportFormat,
  transferKeys,
  useTransferDrawer,
} from "../features/transfer";
import { asyncExportScope } from "./async-export-scope";
import { type AdminCsvExportRequest, exportAdminCsv, type QuickExportFormat } from "./export-csv";
import { ExportFailureDetail } from "./export-failure-detail";
import { consoleSessionSignal } from "./session-requests";

/** 去除 signal 后的导出请求配置，由按钮托管取消信号。 */
export type CsvExportButtonRequest = AdminCsvExportRequest extends infer R
  ? R extends AdminCsvExportRequest
    ? Omit<R, "signal">
    : never
  : never;

export interface CsvExportButtonProps {
  request: CsvExportButtonRequest;
  label?: string;
  disabled?: boolean;
}

function errorDuration(error: unknown): number {
  return (error instanceof ApiProblemError && error.status >= 500) || isUnauthorizedError(error)
    ? 0
    : 8;
}

export function CsvExportButton({
  request,
  label = "导出 CSV",
  disabled = false,
}: CsvExportButtonProps): ReactElement {
  const { message, notification } = App.useApp();
  const client = useContext(QueryClientContext);
  const openDrawer = useTransferDrawer((state) => state.openDrawer);
  const [pending, setPending] = useState<"quick" | "async" | null>(null);
  const controller = useRef<AbortController | null>(null);
  const scope = asyncExportScope(request);
  const noticeKey = useId() + JSON.stringify([request.path, request.query]);
  // 通知内的异步入口只对应失败时的筛选条件，离开这组条件后同时撤下入口。
  useEffect(
    () => () => {
      controller.current?.abort();
      notification.destroy(noticeKey);
    },
    [notification, noticeKey],
  );

  function begin(kind: "quick" | "async"): AbortSignal | undefined {
    if (disabled || controller.current) return;
    controller.current = new AbortController();
    setPending(kind);
    return client
      ? AbortSignal.any([controller.current.signal, consoleSessionSignal(client)])
      : controller.current.signal;
  }

  async function handleAsyncExport(format: TransferExportFormat): Promise<void> {
    if (!client || !scope?.matchesFilters) return;
    const signal = begin("async");
    if (!signal) return;
    notification.destroy(noticeKey);
    try {
      const job = await submitTransferExport(
        { dataset: scope.dataset, from: scope.from, to: scope.to, format },
        signal,
      );
      await client.invalidateQueries({ queryKey: transferKeys.lists });
      if (signal.aborted) return;
      message.success("已创建异步大数据导出任务");
      openDrawer({ tab: "jobs", highlightJobId: job.id ?? null, exportDataset: scope.dataset });
    } catch (error) {
      if (!signal.aborted)
        notification.error({
          title: "创建异步大数据导出失败",
          description: <ExportFailureDetail error={error} />,
          duration: errorDuration(error),
        });
    } finally {
      controller.current = null;
      setPending(null);
    }
  }

  async function handleQuickExport(format: QuickExportFormat): Promise<void> {
    const signal = begin("quick");
    if (!signal) return;
    try {
      await exportAdminCsv({ ...request, signal }, format);
      message.success("已开始下载导出文件");
    } catch (error) {
      if (!signal.aborted)
        notification.error({
          key: noticeKey,
          title: format === "xlsx" ? "导出 Excel 失败" : "导出 CSV 失败",
          description: (
            <ExportFailureDetail
              error={error}
              quickExport
              onFallbackAsyncExport={
                client && scope?.matchesFilters
                  ? () => {
                      if (!signal.aborted) void handleAsyncExport("XLSX");
                    }
                  : undefined
              }
            />
          ),
          duration: errorDuration(error),
        });
    } finally {
      controller.current = null;
      setPending(null);
    }
  }

  const items: NonNullable<MenuProps["items"]> = [
    {
      key: "quick-csv",
      label: "快速导出 CSV（≤ 10,000 行）",
      icon: <FileTextOutlined aria-hidden="true" />,
      onClick: () => void handleQuickExport("csv"),
    },
    {
      key: "quick-xlsx",
      label: "快速导出 Excel (.xlsx)（≤ 10,000 行）",
      icon: <FileExcelOutlined aria-hidden="true" />,
      onClick: () => void handleQuickExport("xlsx"),
    },
  ];
  if (client && scope) {
    items.push({ type: "divider" });
    if (scope.matchesFilters) {
      items.push(
        {
          key: "async-xlsx",
          label: "创建异步大数据导出（Excel .xlsx）",
          icon: <CloudDownloadOutlined aria-hidden="true" />,
          onClick: () => void handleAsyncExport("XLSX"),
        },
        {
          key: "async-csv",
          label: "创建异步大数据导出（CSV）",
          icon: <CloudDownloadOutlined aria-hidden="true" />,
          onClick: () => void handleAsyncExport("CSV"),
        },
      );
    } else {
      items.push({ key: "async-unavailable", disabled: true, label: "当前筛选仅支持快速导出" });
    }
  }
  items.push(
    { type: "divider" },
    {
      key: "open-center",
      label: "打开导入导出任务中心",
      icon: <SwapOutlined aria-hidden="true" />,
      onClick: () => openDrawer({ tab: "jobs", exportDataset: scope?.dataset ?? null }),
    },
  );

  const unavailable = disabled || pending !== null;
  return (
    <Space.Compact>
      <Button
        autoInsertSpace={false}
        icon={<DownloadOutlined aria-hidden="true" />}
        loading={pending === "quick"}
        disabled={unavailable}
        onClick={() => void handleQuickExport("csv")}
      >
        {label}
      </Button>
      <Dropdown trigger={["click"]} disabled={unavailable} menu={{ items }}>
        <Button
          aria-label="更多导出选项"
          icon={<DownOutlined aria-hidden="true" />}
          loading={pending === "async"}
          disabled={unavailable}
        />
      </Dropdown>
    </Space.Compact>
  );
}
