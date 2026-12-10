import { CloudDownloadOutlined, UnorderedListOutlined, UploadOutlined } from "@ant-design/icons";
import { Space, Tabs } from "antd";
import type { ReactElement } from "react";
import type {
  TransferDrawerTab,
  TransferExportDataset,
  TransferImportDataset,
  TransferSearch,
} from "../schemas/transfer";
import { TransferExportForm } from "./transfer-export-form";
import { TransferImportPanel } from "./transfer-import-panel";
import { TransferJobTable } from "./transfer-job-table";

export interface TransferCenterContentProps {
  search: TransferSearch;
  currentUserId?: string | undefined;
  highlightJobId?: string | null | undefined;
  presetExportDataset?: TransferExportDataset | null | undefined;
  presetImportDataset?: TransferImportDataset | null | undefined;
  pollIntervalMs?: number | undefined;
  onSearchChange: (patch: Partial<TransferSearch>, replace?: boolean) => void;
  onJobHighlighted: (jobId: string | null) => void;
}

/**
 * 共享的任务中心核心视图，同时服务于全局抽屉与独立管理页（`/admin/ops/transfers`）。
 */
export function TransferCenterContent({
  search,
  currentUserId,
  highlightJobId,
  presetExportDataset,
  presetImportDataset,
  pollIntervalMs,
  onSearchChange,
  onJobHighlighted,
}: TransferCenterContentProps): ReactElement {
  return (
    <Tabs
      activeKey={search.tab ?? "jobs"}
      onChange={(key) => onSearchChange({ tab: key as TransferDrawerTab })}
      items={[
        {
          key: "jobs",
          label: (
            <Space size={6}>
              <UnorderedListOutlined aria-hidden="true" />
              <span>任务列表</span>
            </Space>
          ),
          children: (
            <TransferJobTable
              status={search.status}
              mine={search.mine}
              currentUserId={currentUserId}
              page={search.page}
              size={search.size}
              highlightJobId={highlightJobId}
              pollIntervalMs={pollIntervalMs}
              onFilterChange={onSearchChange}
              onReset={() => onSearchChange({ status: undefined, mine: undefined, page: 0 })}
            />
          ),
        },
        {
          key: "import",
          label: (
            <Space size={6}>
              <UploadOutlined aria-hidden="true" />
              <span>发起异步导入</span>
            </Space>
          ),
          children: (
            <TransferImportPanel
              key={presetImportDataset ?? "default-import"}
              defaultDataset={presetImportDataset}
              pollIntervalMs={pollIntervalMs}
              onJobCreated={(job) => {
                if (job.id) onJobHighlighted(job.id);
              }}
            />
          ),
        },
        {
          key: "export",
          label: (
            <Space size={6}>
              <CloudDownloadOutlined aria-hidden="true" />
              <span>新建异步导出</span>
            </Space>
          ),
          children: (
            <TransferExportForm
              key={presetExportDataset ?? "default-export"}
              defaultDataset={presetExportDataset}
              onSubmitted={(job) => {
                if (job.id) onJobHighlighted(job.id);
                onSearchChange({ status: undefined, page: 0, tab: "jobs" });
              }}
            />
          ),
        },
      ]}
    />
  );
}
