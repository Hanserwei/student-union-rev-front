import { SwapOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import type { ReactElement } from "react";
import { useTransferDrawer } from "../hooks/use-transfer-drawer";

/** 顶栏「导入导出任务中心」快捷入口按钮（仅管理员可见）。 */
export function TransferCenterTrigger(): ReactElement {
  const openDrawer = useTransferDrawer((state) => state.openDrawer);
  return (
    <Tooltip title="导入导出任务中心">
      <Button
        type="text"
        aria-label="打开导入导出任务中心"
        icon={<SwapOutlined aria-hidden="true" />}
        onClick={() => openDrawer({ tab: "jobs" })}
      />
    </Tooltip>
  );
}
