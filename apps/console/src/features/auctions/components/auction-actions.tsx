import { isConflictError } from "@student-union/api-client";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from "@student-union/ui";
import { useMutation } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { cancelAuction, changeStatus } from "../api/mutations";
import type { AuctionDetail } from "../api/queries";

interface Props {
  auctionId: string;
  detail: AuctionDetail;
  now: number;
  refresh: () => Promise<void>;
}
export function AuctionActions({ auctionId, detail, now, refresh }: Props): ReactElement {
  const [settleVersion, setSettleVersion] = useState<number | null>(null);
  const [receipt, setReceipt] = useState("");
  const action = useMutation({
    // 避免恢复网络后延迟执行交割，操作员应先重新核对最新状态。
    networkMode: "always",
    mutationFn: ({ kind, version }: { kind: "activate" | "settle"; version: number }) =>
      changeStatus(kind, auctionId, version),
    onSuccess: async (_result, { kind }) => {
      setReceipt(kind === "activate" ? "场次已上架。" : "场次交割完成。");
      setSettleVersion(null);
      await refresh();
    },
  });
  const blocked = action.isPending || isConflictError(action.error);
  function recover(): void {
    setSettleVersion(null);
    action.reset();
    void refresh();
  }
  const reversible = detail.status === "ACTIVE" || detail.status === "SCHEDULED";
  const due = now >= Date.parse(detail.effectiveEndsAt ?? "");
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {detail.status === "SCHEDULED" && (
          <Button
            variant="outline"
            disabled={blocked || !(now < Date.parse(detail.scheduledEndsAt ?? ""))}
            onClick={() => action.mutate({ kind: "activate", version: detail.version })}
          >
            上架场次
          </Button>
        )}
        {detail.status === "ACTIVE" && (
          <>
            <Button
              variant="outline"
              disabled={blocked || !due}
              onClick={() => {
                action.reset();
                setSettleVersion(detail.version);
              }}
            >
              手动交割
            </Button>
            {!due && <span className="text-xs text-muted-foreground">实际截止后可手动交割</span>}
          </>
        )}
        {reversible && (
          <ReasonDialog
            title="取消场次"
            description="确认后将关闭竞拍，按会员顺序全额退回所有冻结持仓。操作理由将记入审计日志。"
            disabled={action.isPending}
            onConfirm={async (reason) => {
              const result = await cancelAuction(auctionId, detail.version, reason);
              setReceipt(
                `已取消场次，退还 ${result.refundedCount} 笔持仓，共 ${result.refundedPointsTotal} 积分。`,
              );
              await refresh();
            }}
            onRefresh={() => void refresh()}
          />
        )}
      </div>
      {receipt && (
        <p role="status" className="text-sm font-medium">
          {receipt}
        </p>
      )}
      {settleVersion === null && (
        <ProblemNotice
          error={action.error}
          onRetry={isConflictError(action.error) ? recover : undefined}
        />
      )}
      <Dialog
        open={settleVersion !== null}
        onOpenChange={(open) => {
          if (!open && !action.isPending) {
            setSettleVersion(null);
            action.reset();
          }
        }}
      >
        <DialogContent>
          <DialogTitle>手动交割</DialogTitle>
          <DialogDescription>结算该场次的冻结持仓，并向中标会员发放资格。</DialogDescription>
          <ProblemNotice
            conflictMessage="场次条件已变化。请核对实际截止时间和最新交割状态。"
            error={action.error}
            onRetry={isConflictError(action.error) ? recover : undefined}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={action.isPending}
              onClick={() => {
                setSettleVersion(null);
                action.reset();
              }}
            >
              返回
            </Button>
            <Button
              disabled={blocked}
              onClick={() => {
                if (settleVersion !== null)
                  action.mutate({ kind: "settle", version: settleVersion });
              }}
            >
              确认交割
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
