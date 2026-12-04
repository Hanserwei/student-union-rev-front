import { ApiProblemError, type components, isUnauthorizedError } from "@student-union/api-client";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { memberKey, meQueryOptions } from "../../identity";
import { incentiveSummaryKey, pointsLedgerKey } from "../../incentives";
import { auctionClient, auctionKey, detailOptions, type TimedResult } from "../api/queries";
import type { AuctionScope } from "./use-auction-scope";

interface BidFailure {
  error: unknown;
  latestMinimum?: number;
}

export function usePlaceBid(
  scope: AuctionScope,
  auctionId: string,
  onAccepted: () => void,
): {
  pending: boolean;
  submit: (amount: number) => Promise<BidFailure | undefined>;
} {
  const cache = useQueryClient();
  const mutationKey = [...auctionKey(scope), "place-bid", auctionId];
  const pending = useIsMutating({ mutationKey, exact: true }) > 0;
  const sessionKey = meQueryOptions().queryKey;
  const bid = useMutation({
    mutationKey,
    // 断网直接反馈，避免稍后使用已变化的金额或其他账号的 Cookie 重放。
    networkMode: "always",
    mutationFn: async (bidAmount: number) => {
      if (!scope.owner || memberKey(cache.getQueryData(sessionKey)) !== scope.owner)
        throw new Error("账号已变更。");
      const { data } = await auctionClient(scope).POST("/api/v1/auctions/{auctionId}/bids", {
        params: { path: { auctionId } },
        body: { bidAmount },
      });
      if (!data) throw new Error("未收到出价回执。");
      return data;
    },
    onSuccess: async (receipt) => {
      if (!scope.owner || memberKey(cache.getQueryData(sessionKey)) !== scope.owner) return;
      const extension =
        receipt.triggeredExtensionSeconds > 0
          ? `，已触发延时 +${receipt.triggeredExtensionSeconds} 秒`
          : "";
      toast.success(`出价成功，本次新增冻结 ${receipt.incrementalFreezeAmount} 分${extension}`);
      onAccepted();
      const scopeKey = auctionKey(scope);
      // 本次冻结影响其他场次的可用积分。标记那些资格过期，立即重读本场和已访问的资产投影。
      await cache.invalidateQueries({
        queryKey: ["me", scope.owner, "auctions"],
        refetchType: "none",
      });
      await Promise.all([
        cache.refetchQueries({ queryKey: [...scopeKey, "detail", auctionId], exact: true }),
        cache.refetchQueries({ queryKey: [...scopeKey, "history", auctionId], exact: true }),
        cache.refetchQueries({ queryKey: [...scopeKey, "mine"] }),
        cache.refetchQueries({ queryKey: [...scopeKey, "lobby"], type: "active" }),
        cache.invalidateQueries({ queryKey: incentiveSummaryKey(scope.owner), refetchType: "all" }),
        cache.invalidateQueries({ queryKey: pointsLedgerKey(scope.owner) }),
      ]);
    },
  });
  async function submit(amount: number): Promise<BidFailure | undefined> {
    if (cache.isMutating({ mutationKey, exact: true })) return;
    try {
      await bid.mutateAsync(amount);
    } catch (error) {
      if (!scope.owner || memberKey(cache.getQueryData(sessionKey)) !== scope.owner) return;
      if (isUnauthorizedError(error)) {
        await cache.invalidateQueries({ queryKey: sessionKey });
        return;
      }
      if (error instanceof ApiProblemError && (error.status === 400 || error.status === 409)) {
        // 出价竞争可能抬高最低价，核对最新资格后由会员再次确认，不自动重提。
        toast.error(error.detail ?? "场次或最低出价已变化，请重新确认。");
        const options = detailOptions(scope, auctionId);
        await cache.invalidateQueries({ queryKey: options.queryKey, exact: true });
        const latest = cache.getQueryData<TimedResult<components["schemas"]["AuctionDetail"]>>(
          options.queryKey,
        );
        const next = latest?.data.eligibility?.minNextBidAmount;
        if (next != null) return { error, latestMinimum: next };
      }
      return { error };
    }
  }
  return { pending, submit };
}
