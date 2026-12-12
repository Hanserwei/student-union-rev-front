import type { components } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { Link } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import type { ReactElement } from "react";

const actionClass =
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-medium motion-safe:transition-transform motion-safe:active:scale-[0.98]";
const primaryAction = `${actionClass} bg-primary text-primary-foreground active:brightness-90`;

interface ReceiptProps {
  receipt: components["schemas"]["SubmissionReceipt"];
  displayCode: string;
  member: boolean;
}

export function ReceiptPage({ receipt, displayCode, member }: ReceiptProps): ReactElement {
  return (
    <section className="grid gap-6 pt-5 wrap-anywhere">
      <header className="grid justify-items-center gap-2.5">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success-soft-foreground">
          <CircleCheck aria-hidden size={32} strokeWidth={1.7} />
        </span>
        <h1 className="text-xl font-semibold tracking-tight">报告已提交</h1>
        <p className="font-mono text-sm tabular-nums text-muted-foreground">{displayCode}</p>
      </header>
      <dl className="divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4 text-sm [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-4 [&_dt]:shrink-0 [&_dt]:text-muted-foreground [&_dd]:text-end [&_dd]:font-medium">
        <div>
          <dt>审核状态</dt>
          <dd>{reportReviewLabels[receipt.reviewStatus ?? "PENDING_REVIEW"]}</dd>
        </div>
        <div>
          <dt>已附带凭证</dt>
          <dd className="tabular-nums">{receipt.evidenceCount} 张</dd>
        </div>
        <div>
          <dt>奖励资格</dt>
          <dd>{receipt.rewardEligible ? "符合奖励资格，审核后确认" : "本次投稿无奖励资格"}</dd>
        </div>
      </dl>
      <div className="grid gap-2 sm:flex sm:justify-center">
        {member && (
          <Link to="/me/reports" className={primaryAction}>
            查看我的报告
          </Link>
        )}
        <Link
          className={member ? `${actionClass} text-primary active:bg-muted` : primaryAction}
          to="/listings/$displayCode"
          params={{ displayCode }}
        >
          返回档案详情
        </Link>
      </div>
    </section>
  );
}
