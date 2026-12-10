import { FullscreenOutlined } from "@ant-design/icons";
import { Link } from "@tanstack/react-router";
import { Drawer } from "antd";
import type { ReactElement } from "react";
import type { ConsoleAccount } from "../../../lib/session";
import { useTransferDrawer } from "../hooks/use-transfer-drawer";
import { TransferCenterContent } from "./transfer-center-content";

interface TransferCenterDrawerProps {
  session: ConsoleAccount;
  pollIntervalMs?: number | undefined;
}

/**
 * 控制台全局「导入导出任务中心」抽屉（仅管理员挂载）。
 * 提交异步导出或点击顶栏快捷入口时自动展开，关闭时销毁内部表格避免后台空轮询。
 */
export function TransferCenterDrawer({
  session,
  pollIntervalMs,
}: TransferCenterDrawerProps): ReactElement {
  const open = useTransferDrawer((s) => s.open);
  const search = useTransferDrawer((s) => s.search);
  const highlightJobId = useTransferDrawer((s) => s.highlightJobId);
  const presetExportDataset = useTransferDrawer((s) => s.presetExportDataset);
  const presetImportDataset = useTransferDrawer((s) => s.presetImportDataset);
  const updateSearch = useTransferDrawer((s) => s.updateSearch);
  const setHighlightJobId = useTransferDrawer((s) => s.setHighlightJobId);
  const closeDrawer = useTransferDrawer((s) => s.closeDrawer);

  return (
    <Drawer
      title="导入导出任务中心"
      placement="right"
      size={920}
      open={open}
      onClose={closeDrawer}
      destroyOnHidden
      extra={
        <Link
          to="/admin/ops/transfers"
          search={search}
          onClick={closeDrawer}
          className="inline-flex items-center gap-1"
        >
          <FullscreenOutlined aria-hidden="true" /> 全屏打开
        </Link>
      }
    >
      {open && (
        <TransferCenterContent
          search={search}
          currentUserId={session.userId}
          highlightJobId={highlightJobId}
          presetExportDataset={presetExportDataset}
          presetImportDataset={presetImportDataset}
          pollIntervalMs={pollIntervalMs}
          onSearchChange={updateSearch}
          onJobHighlighted={setHighlightJobId}
        />
      )}
    </Drawer>
  );
}
