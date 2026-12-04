import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";

type Detail = components["schemas"]["AuctionDetail"];
export function SettlementPanel({ detail }: { detail: Detail }): ReactElement | null {
  const status = detail.session?.status;
  if (status !== "CANCELLED" && status !== "SETTLED") return null;
  const { winner } = detail;
  return (
    <section className="grid gap-2 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">
        {status === "CANCELLED" ? "场次已取消" : winner ? "中标结果" : "本场流拍"}
      </h2>
      {status === "CANCELLED" ? (
        <p className="text-sm">本场冻结积分已全额返还。</p>
      ) : winner ? (
        <>
          <div className="flex items-center gap-2">
            <PublicAvatar src={winner.bidder?.avatarUrl} />
            <strong className="text-success wrap-anywhere">
              {winner.bidder?.displayName ?? "会员"}
            </strong>
          </div>
          {winner.qualification?.qualificationName && (
            <p className="text-sm wrap-anywhere">
              获授资格 · {winner.qualification.qualificationName}
            </p>
          )}
          {winner.qualification?.grantedAt && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatLocal(winner.qualification.grantedAt)} 授予
            </p>
          )}
        </>
      ) : (
        <p className="text-sm">本场未产生中标人。</p>
      )}
    </section>
  );
}
