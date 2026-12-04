import type { components } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { Card } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import type { ReactElement } from "react";

interface ReceiptProps {
  receipt: components["schemas"]["SubmissionReceipt"];
  displayCode: string;
  member: boolean;
}

export function ReceiptPage({ receipt, displayCode, member }: ReceiptProps): ReactElement {
  return (
    <Card className="grid justify-items-start gap-3 rounded-xl p-4">
      <CircleCheck aria-hidden className="size-8 text-success" />
      <h1 className="text-xl font-semibold">报告已提交</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">审核状态</dt>
        <dd>{reportReviewLabels[receipt.reviewStatus ?? "PENDING_REVIEW"]}</dd>
        <dt className="text-muted-foreground">已附带凭证</dt>
        <dd className="tabular-nums">{receipt.evidenceCount} 张</dd>
        <dt className="text-muted-foreground">奖励资格</dt>
        <dd>{receipt.rewardEligible ? "符合奖励资格，审核后确认" : "本次投稿无奖励资格"}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">
        <Link
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm"
          to="/listings/$displayCode"
          params={{ displayCode }}
        >
          返回档案详情
        </Link>
        {member && (
          <Link
            className="inline-flex min-h-11 items-center px-3 text-sm text-primary"
            to="/me/reports"
          >
            查看我的报告
          </Link>
        )}
      </div>
    </Card>
  );
}
