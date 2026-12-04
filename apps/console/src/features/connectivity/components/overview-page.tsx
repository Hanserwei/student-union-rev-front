import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import type { ReactElement } from "react";
import { publicProbeOptions } from "../api/probes";
import { ProbePanel } from "./probe-panel";

export function OverviewPage(): ReactElement {
  const { access } = useSearch({ from: "/" });
  const ping = useQuery(publicProbeOptions);
  return (
    <div className="console-content">
      <div className="page-head">
        <h1>工作台概览</h1>
        <Button variant="outline" disabled={ping.isFetching} onClick={() => void ping.refetch()}>
          <RefreshCw size={15} aria-hidden="true" />
          重新检测
        </Button>
      </div>
      {access && (
        <p role="alert" className="access-message">
          {access === "session" ? "请先登录管理员账户。" : "当前会话没有管理员权限。"}
        </p>
      )}
      <ProbePanel
        title="公共服务连通性"
        path="/api/v1/public/ping"
        response={ping.isError ? undefined : ping.data}
        error={ping.error}
      />
    </div>
  );
}
