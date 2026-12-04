import {
  ApiProblemError,
  type components,
  createWebClient,
  isUnauthorizedError,
} from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Button } from "@student-union/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { toast } from "sonner";
import { useCityCode } from "../../../lib/city";
import { TraceId } from "../../../lib/trace-id";
import { memberKey, meQueryOptions } from "../../identity";
import { badgesOptions, incentiveSummaryKey, pointsLedgerKey, tasksKey } from "../api/assets";
import { ProgressBar } from "../assets/progress-bar";

interface TaskCardProps {
  task: components["schemas"]["TaskView"];
  owner: string;
}

export function TaskCard({ task, owner }: TaskCardProps): ReactElement {
  const city = useCityCode();
  const cache = useQueryClient();
  const mutationKey = ["me", owner, "incentives", "claim", task.id];
  const currentOwner = (): string | undefined =>
    memberKey(cache.getQueryData(meQueryOptions().queryKey));
  const claim = useMutation({
    mutationKey,
    // 领取绑定当前会话，避免断网后使用已切换的 Cookie 重放。
    networkMode: "always",
    mutationFn: async (taskId: string) => {
      if (currentOwner() !== owner) throw new Error("账号已变更");
      await createWebClient({ getCityCode: () => city }).fetch.POST(
        "/api/v1/me/incentives/tasks/{taskId}/claim",
        { params: { path: { taskId } } },
      );
    },
    onSuccess: async () => {
      if (currentOwner() !== owner) return;
      toast.success("任务奖励已领取");
      await Promise.all([
        cache.invalidateQueries({ queryKey: tasksKey(owner) }),
        cache.invalidateQueries({ queryKey: incentiveSummaryKey(owner), refetchType: "all" }),
        cache.invalidateQueries({ queryKey: pointsLedgerKey(owner), refetchType: "all" }),
        cache.invalidateQueries({ queryKey: badgesOptions(owner).queryKey }),
        // 奖励同时影响可用积分与信誉，旧场次的出价资格也须重新读取。
        cache.invalidateQueries({ queryKey: ["me", owner, "auctions"] }),
      ]);
    },
    onError: async (error) => {
      if (currentOwner() !== owner) return;
      if (isUnauthorizedError(error))
        await cache.invalidateQueries({ queryKey: meQueryOptions().queryKey });
      else if (error instanceof ApiProblemError && (error.status === 400 || error.status === 409)) {
        await cache.invalidateQueries({ queryKey: tasksKey(owner) });
      }
    },
  });
  const problem = claim.error instanceof ApiProblemError ? claim.error : undefined;
  const errorMessage =
    problem?.status === 400
      ? "任务尚未达到领取条件。"
      : problem?.status === 409
        ? "这份任务奖励已被领取。"
        : (problem?.message ?? "领取未完成，请稍后重试。");
  return (
    <li className="grid gap-3 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-1">
        <h2 className="wrap-anywhere text-base font-semibold">{task.title || "会员任务"}</h2>
        {task.description && (
          <p className="wrap-anywhere text-sm text-muted-foreground">{task.description}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-primary tabular-nums">
        <span>积分 +{task.rewardPoints}</span>
        <span>信誉 +{task.rewardReputation}</span>
      </div>
      <div className="grid gap-1.5">
        <p className="text-xs text-muted-foreground tabular-nums">
          任务进度 {task.currentValue} / {task.targetValue}
        </p>
        <ProgressBar
          label={`${task.title || "任务"}进度`}
          value={task.currentValue}
          max={task.targetValue}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant={task.status === "CLAIMABLE" ? "default" : "outline"}
          disabled={task.status !== "CLAIMABLE" || !task.id || claim.isPending}
          onClick={() => {
            if (task.id && !cache.isMutating({ mutationKey, exact: true })) claim.mutate(task.id);
          }}
        >
          {task.status === "CLAIMED"
            ? "已领取"
            : claim.isPending
              ? "领取中…"
              : task.status === "CLAIMABLE"
                ? "领取奖励"
                : "进行中"}
        </Button>
        {task.status === "CLAIMED" && task.claimedAt && (
          <time className="text-xs text-muted-foreground tabular-nums" dateTime={task.claimedAt}>
            {formatLocal(task.claimedAt)}
          </time>
        )}
      </div>
      {claim.isError && (
        <div role="alert" className="grid gap-1 text-sm text-destructive">
          {errorMessage}
          {problem && problem.status >= 500 && problem.traceId && (
            <TraceId value={problem.traceId} />
          )}
        </div>
      )}
    </li>
  );
}
