import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { CircleOff, RotateCcw, Trophy } from "lucide-react";
import type { ReactElement } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";

type Detail = components["schemas"]["AuctionDetail"];
export function SettlementPanel({ detail }: { detail: Detail }): ReactElement | null {
  const status = detail.session?.status;
  if (status !== "CANCELLED" && status !== "SETTLED") return null;
  const cancelled = status === "CANCELLED";
  const winner = !cancelled && detail.winner;
  const Icon = cancelled ? RotateCcw : winner ? Trophy : CircleOff;
  return (
    <section
      className={`flex items-start gap-3 rounded-2xl p-4 ${winner ? "bg-linear-to-br from-warning-soft to-surface-subtle" : "bg-surface-subtle"}`}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-full ${winner ? "bg-warning-soft text-warning-soft-foreground" : "bg-muted text-muted-foreground"}`}
      >
        <Icon size={21} aria-hidden />
      </span>
      <div className="grid min-w-0 gap-2">
        <h2 className="font-semibold">
          {cancelled ? "场次已取消" : winner ? "中标结果" : "本场流拍"}
        </h2>
        {winner ? (
          <>
            <div className="flex min-w-0 items-center gap-2">
              <PublicAvatar src={winner.bidder?.avatarUrl} size="size-7" />
              <strong className="truncate text-success">
                {winner.bidder?.displayName || "会员"}
              </strong>
            </div>
            {winner.qualification?.qualificationName && (
              <p className="text-sm wrap-anywhere">
                获授资格 · {winner.qualification.qualificationName}
              </p>
            )}
            {winner.qualification?.grantedAt && (
              <time
                dateTime={winner.qualification.grantedAt}
                className="text-xs text-muted-foreground tabular-nums"
              >
                {formatLocal(winner.qualification.grantedAt)} 授予
              </time>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {cancelled ? "本场冻结积分已全额返还。" : "本场未产生中标人。"}
          </p>
        )}
      </div>
    </section>
  );
}
