import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";
import { MemberLink } from "../../users";
import type { AuctionDetail } from "../api/queries";

const time = (value: string | undefined | null): string | undefined =>
  value ? formatLocal(value) : undefined;
export function AuctionOverview({ detail }: { detail: AuctionDetail }): ReactElement {
  const rules = detail.rules;
  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4" aria-label="场次资料">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        {Object.entries({
          开始时间: time(detail.startsAt),
          原定截止: time(detail.scheduledEndsAt),
          实际截止: time(detail.effectiveEndsAt),
          累计延时秒数: detail.totalExtendedSeconds,
          出价次数: detail.bidCount,
          最高出价: detail.highestBidAmount,
          冻结持仓数: detail.heldCount,
          冻结总积分: detail.heldPointsTotal,
          已退回持仓数: detail.refundedCount,
          交割时间: time(detail.settledAt),
          起拍积分: rules?.startingPrice,
          最小加价积分: rules?.minBidIncrement,
          防狙击窗口秒数: rules?.antiSnipingWindowSeconds,
          单次延时秒数: rules?.extensionStepSeconds,
          累计延时上限秒数: rules?.maxTotalExtensionSeconds,
          奖励资格:
            rules &&
            [rules.rewardQualificationName, rules.rewardQualificationCode]
              .filter(Boolean)
              .join(" · "),
        }).map(
          ([label, value]) =>
            value != null &&
            value !== "" && (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 wrap-anywhere text-sm font-medium">{value}</dd>
              </div>
            ),
        )}
      </dl>
      {detail.status === "SETTLED" && (
        <div className="grid gap-1 rounded-md bg-muted/50 p-3 text-sm">
          {detail.winnerUserId ? (
            <p>
              中标会员 · <MemberLink userId={detail.winnerUserId} />
            </p>
          ) : (
            <p>本场无中标会员</p>
          )}
          {detail.qualification && (
            <p>
              已发放资格 · {detail.qualification.qualificationName}{" "}
              {detail.qualification.qualificationCode} {time(detail.qualification.grantedAt)}
            </p>
          )}
        </div>
      )}
      {Object.entries({
        标的描述: detail.itemDescription,
        竞拍规则说明: detail.rulesText,
        竞拍须知: detail.noticeText,
      }).map(
        ([label, text]) =>
          text && (
            <div key={label} className="min-w-0">
              <h2 className="text-xs text-muted-foreground">{label}</h2>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm">{text}</p>
            </div>
          ),
      )}
    </section>
  );
}
