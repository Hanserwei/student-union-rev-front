import { Button } from "@student-union/ui";
import { useLoaderData, useRouter, useRouterState } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import type { ReactElement } from "react";
import { ProbePanel } from "./probe-panel";

export function AdminProbePage(): ReactElement {
  const result = useLoaderData({ from: "/admin-probe" });
  const router = useRouter();
  const pending = useRouterState({ select: (state) => state.isLoading });
  return (
    <div className="console-content">
      <div className="page-head">
        <h1>管理端探针</h1>
        <Button variant="outline" disabled={pending} onClick={() => void router.invalidate()}>
          <RefreshCw size={15} aria-hidden="true" />
          重新检测
        </Button>
      </div>
      <ProbePanel title="管理接口连通性" path="/api/v1/admin/regions/stats" response={result} />
      <p className="text-sm text-muted-foreground">
        管理请求省略 X-City-Code，由接口参数选择城市。
      </p>
    </div>
  );
}
