import { formatLocal } from "@student-union/domain";
import { Alert, Card, Descriptions, Typography } from "antd";
import type { ReactElement } from "react";
import { MemberLink } from "../../users";
import type { AuctionDetail } from "../api/queries";

const time = (value: string | undefined | null): string | undefined =>
  value ? formatLocal(value) : undefined;

export function AuctionOverview({ detail }: { detail: AuctionDetail }): ReactElement {
  const rules = detail.rules;
  const entries = Object.entries({
    "开始时间（本地）": time(detail.startsAt),
    "原定截止（本地）": time(detail.scheduledEndsAt),
    "实际截止（本地）": time(detail.effectiveEndsAt),
    累计延时秒数: detail.totalExtendedSeconds,
    出价次数: detail.bidCount,
    最高出价: detail.highestBidAmount,
    冻结持仓数: detail.heldCount,
    冻结总积分: detail.heldPointsTotal,
    已退回持仓数: detail.refundedCount,
    "交割时间（本地）": time(detail.settledAt),
    起拍积分: rules?.startingPrice,
    最小加价积分: rules?.minBidIncrement,
    防狙击窗口秒数: rules?.antiSnipingWindowSeconds,
    单次延时秒数: rules?.extensionStepSeconds,
    累计延时上限秒数: rules?.maxTotalExtensionSeconds,
    奖励资格:
      rules &&
      [rules.rewardQualificationName, rules.rewardQualificationCode].filter(Boolean).join(" · "),
  }).filter(([, value]) => value != null && value !== "");

  const notes = Object.entries({
    标的描述: detail.itemDescription,
    竞拍规则说明: detail.rulesText,
    竞拍须知: detail.noticeText,
  }).filter(([, text]) => Boolean(text));

  return (
    <section aria-label="场次资料">
      <Card size="small" title="场次资料">
        <div className="grid gap-4">
          <Descriptions
            size="small"
            column={{ xs: 1, sm: 2, md: 3, xl: 4 }}
            className="tabular-nums"
            items={entries.map(([label, value]) => ({
              key: label,
              label,
              children: <span className="wrap-anywhere">{value}</span>,
            }))}
          />
          {detail.status === "SETTLED" && (
            <Alert
              type="success"
              showIcon
              title={
                detail.winnerUserId ? (
                  <span>
                    中标会员 · <MemberLink userId={detail.winnerUserId} />
                  </span>
                ) : (
                  "本场无中标会员"
                )
              }
              description={
                detail.qualification ? (
                  <span>
                    已发放资格 · {detail.qualification.qualificationName}{" "}
                    {detail.qualification.qualificationCode} {time(detail.qualification.grantedAt)}
                  </span>
                ) : undefined
              }
            />
          )}
          {notes.length > 0 && (
            <div className="grid gap-3 border-t border-[var(--ant-color-border-secondary)] pt-3">
              {notes.map(([label, text]) => (
                <div key={label} className="min-w-0">
                  <Typography.Text type="secondary" className="text-xs">
                    {label}
                  </Typography.Text>
                  <Typography.Paragraph className="mt-1! mb-0! whitespace-pre-wrap wrap-anywhere text-sm">
                    {text}
                  </Typography.Paragraph>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
