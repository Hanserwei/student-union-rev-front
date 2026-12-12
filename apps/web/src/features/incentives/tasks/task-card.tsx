import {
  ApiProblemError,
  type components,
  createWebClient,
  isUnauthorizedError,
} from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge, Button } from "@student-union/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Coins, Gift, ShieldCheck } from "lucide-react";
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
  const ready = task.status === "CLAIMABLE";
  const received = task.status === "CLAIMED";
  return (
    <li
      className={`grid min-w-0 gap-3 rounded-2xl p-4 ${ready ? "bg-linear-to-br from-primary-soft to-surface-subtle" : "bg-surface-subtle"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={ready ? "default" : "warning"} className="gap-1.5 px-2.5 py-1.5 text-xs">
          <Coins size={14} aria-hidden />
          积分 +{task.rewardPoints}
        </Badge>
        <Badge variant="success" className="gap-1.5 px-2.5 py-1.5 text-xs">
          <ShieldCheck size={14} aria-hidden />
          信誉 +{task.rewardReputation}
        </Badge>
      </div>
      <div className="grid gap-1">
        <h2 className="text-base font-semibold wrap-anywhere">{task.title || "会员任务"}</h2>
        {task.description && (
          <p className="text-sm leading-relaxed text-muted-foreground wrap-anywhere">
            {task.description}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid min-w-28 flex-1 gap-2">
          <p className="text-xs text-muted-foreground tabular-nums wrap-anywhere">
            任务进度 {task.currentValue} / {task.targetValue}
          </p>
          <ProgressBar
            label={`${task.title || "任务"}进度`}
            value={task.currentValue}
            max={task.targetValue}
            tone={received ? "success" : "primary"}
          />
        </div>
        <Button
          className={`min-w-24 rounded-full ${ready ? "" : received ? "bg-success-soft text-success-soft-foreground disabled:opacity-100" : "bg-muted text-muted-foreground disabled:opacity-100"}`}
          variant={ready ? "default" : "ghost"}
          disabled={!ready || !task.id || claim.isPending}
          onClick={() => {
            if (task.id && !cache.isMutating({ mutationKey, exact: true })) claim.mutate(task.id);
          }}
        >
          {received ? <Check size={16} aria-hidden /> : ready && <Gift size={16} aria-hidden />}
          {received ? "已领取" : claim.isPending ? "领取中…" : ready ? "领取奖励" : "进行中"}
        </Button>
      </div>
      {received && task.claimedAt && (
        <time className="text-xs text-muted-foreground tabular-nums" dateTime={task.claimedAt}>
          {formatLocal(task.claimedAt)}
        </time>
      )}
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
