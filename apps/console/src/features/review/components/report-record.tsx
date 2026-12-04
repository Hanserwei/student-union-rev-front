import type { components } from "@student-union/api-client";
import { formatLocal, reportReviewLabels } from "@student-union/domain";
import { Card } from "@student-union/ui";
import type { ReactElement } from "react";
import { complianceLabels } from "../schemas/queue";
import { statusLabel } from "./status-label";

export function ReportRecord({
  report,
}: {
  report: components["schemas"]["ReviewReportDetail"];
}): ReactElement {
  const c = report.content;
  const facts = [
    ["关联档案", [report.displayCode, report.stageName].filter(Boolean).join(" · ")],
    ["投稿身份", report.guestSubmission ? "游客" : report.anonymous ? "匿名会员" : "会员"],
    ["投稿时间", report.createdAt && formatLocal(report.createdAt)],
    ["审核状态", statusLabel(reportReviewLabels, report.status)],
    ["合规状态", statusLabel(complianceLabels, report.complianceStatus)],
    ["成年年龄段", c?.ageBracket],
    ["外形", c?.bodyTypeLabel],
    ["身高", c?.heightLabel],
    ["体重", c?.weightLabel],
    ["照片相似度", c?.photoSimilarityLabel],
    ["体验项目", c?.serviceItems?.join("、")],
    ["性价比评分", c?.valueRating],
    ["推荐评分", c?.recommendationRating],
  ];
  return (
    <Card className="grid gap-3">
      <h2 className="font-semibold">报告资料</h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {facts.map(([label, value]) => (
          <div className="contents" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="wrap-anywhere">{value || value === 0 ? value : "—"}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h3 className="mb-2 text-sm font-semibold">体验正文</h3>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">
          {c?.experienceText ?? "未填写体验正文"}
        </p>
      </section>
      {report.rejectionReason && <p className="text-sm">驳回原因 · {report.rejectionReason}</p>}
    </Card>
  );
}
