import type { components } from "@student-union/api-client";
import { formatLocal, reportReviewLabels } from "@student-union/domain";
import { Alert, Card, Descriptions, type DescriptionsProps, Space, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { StatusBadge } from "../../../lib/status-badge";
import { complianceLabels } from "../schemas/queue";

function displayText(value: string | number | null | undefined): string {
  return value || value === 0 ? String(value) : "—";
}

export function ReportRecord({
  report,
}: {
  report: components["schemas"]["ReviewReportDetail"];
}): ReactElement {
  const c = report.content;
  const items: NonNullable<DescriptionsProps["items"]> = [
    {
      key: "listing",
      label: "关联档案",
      children: displayText([report.displayCode, report.stageName].filter(Boolean).join(" · ")),
    },
    {
      key: "author",
      label: "投稿身份",
      children: (
        <Tag variant="filled">
          {report.guestSubmission ? "游客" : report.anonymous ? "匿名会员" : "会员"}
        </Tag>
      ),
    },
    {
      key: "createdAt",
      label: "投稿时间",
      children: report.createdAt ? formatLocal(report.createdAt) : "—",
    },
    {
      key: "status",
      label: "审核状态",
      children: <StatusBadge labels={reportReviewLabels} value={report.status} />,
    },
    {
      key: "complianceStatus",
      label: "合规状态",
      children: <StatusBadge labels={complianceLabels} value={report.complianceStatus} />,
    },
    { key: "ageBracket", label: "成年年龄段", children: displayText(c?.ageBracket) },
    { key: "bodyType", label: "外形", children: displayText(c?.bodyTypeLabel) },
    { key: "height", label: "身高", children: displayText(c?.heightLabel) },
    { key: "weight", label: "体重", children: displayText(c?.weightLabel) },
    {
      key: "photoSimilarity",
      label: "照片相似度",
      children: displayText(c?.photoSimilarityLabel),
    },
    { key: "valueRating", label: "性价比评分", children: displayText(c?.valueRating) },
    {
      key: "recommendationRating",
      label: "推荐评分",
      children: displayText(c?.recommendationRating),
    },
    {
      key: "serviceItems",
      label: "体验项目",
      span: { xs: 1, sm: 2 },
      children: c?.serviceItems?.length ? (
        <Space wrap size={[4, 4]}>
          {c.serviceItems.map((item) => (
            <Tag key={item} variant="filled">
              {item}
            </Tag>
          ))}
        </Space>
      ) : (
        "—"
      ),
    },
  ];

  return (
    <Card size="small" title="报告资料">
      <div className="grid gap-4">
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }} items={items} />
        <section>
          <Typography.Title level={5} className="mb-2! mt-0!">
            体验正文
          </Typography.Title>
          <Typography.Paragraph className="mb-0! whitespace-pre-wrap wrap-anywhere">
            {c?.experienceText ?? "未填写体验正文"}
          </Typography.Paragraph>
        </section>
        {report.rejectionReason && (
          <Alert type="warning" showIcon title={`驳回原因 · ${report.rejectionReason}`} />
        )}
      </div>
    </Card>
  );
}
