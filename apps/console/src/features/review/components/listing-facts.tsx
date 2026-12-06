import type { components } from "@student-union/api-client";
import { Card, Descriptions, type DescriptionsProps, Space, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { StatusBadge } from "../../../lib/status-badge";
import { complianceLabels, publishLabels } from "../schemas/queue";
import { statusLabel } from "./status-label";

interface FactsProps {
  listing: components["schemas"]["AdminListingDetail"];
}

function displayText(value: string | number | null | undefined): string {
  return value || value === 0 ? String(value) : "—";
}

export function ListingFacts({ listing }: FactsProps): ReactElement {
  const items: NonNullable<DescriptionsProps["items"]> = [
    { key: "displayCode", label: "档案编号", children: displayText(listing.displayCode) },
    { key: "stageName", label: "花名", children: displayText(listing.stageName) },
    { key: "aliases", label: "历史编号", children: displayText(listing.aliases?.join("、")) },
    {
      key: "region",
      label: "城市 / 行政区",
      children: displayText([listing.cityCode, listing.districtId].filter(Boolean).join(" / ")),
    },
    { key: "landmark", label: "地标", children: displayText(listing.landmark) },
    { key: "age", label: "年龄", children: displayText(listing.age) },
    {
      key: "heightCm",
      label: "身高",
      children: listing.heightCm != null ? `${listing.heightCm} cm` : "—",
    },
    { key: "weight", label: "体重", children: displayText(listing.weightDescription) },
    { key: "cup", label: "罩杯", children: displayText(listing.cupDescription) },
    { key: "verifiedOn", label: "认证日期", children: displayText(listing.publicVerifiedOn) },
    {
      key: "availability",
      label: "营业状态",
      children: (
        <Tag variant="filled">
          {statusLabel(
            { OPEN: "营业中", RESTING: "休息中", UNKNOWN: "待确认" },
            listing.availabilityStatus,
          )}
        </Tag>
      ),
    },
    {
      key: "publishStatus",
      label: "发布状态",
      children: <StatusBadge labels={publishLabels} value={listing.publishStatus} />,
    },
    {
      key: "complianceStatus",
      label: "合规状态",
      span: "filled",
      children: <StatusBadge labels={complianceLabels} value={listing.complianceStatus} />,
    },
    {
      key: "tagIds",
      label: "标签 ID",
      span: { xs: 1, sm: 2 },
      children: listing.tagIds?.length ? (
        <Space wrap size={[4, 4]}>
          {listing.tagIds.map((tagId) => (
            <Tag key={tagId} variant="filled">
              {tagId}
            </Tag>
          ))}
        </Space>
      ) : (
        "—"
      ),
    },
    {
      key: "profileSummary",
      label: "资料简介",
      span: { xs: 1, sm: 2 },
      children: (
        <span className="whitespace-pre-wrap wrap-anywhere">
          {displayText(listing.profileSummary)}
        </span>
      ),
    },
    {
      key: "serviceDescription",
      label: "服务说明",
      span: { xs: 1, sm: 2 },
      children: (
        <span className="whitespace-pre-wrap wrap-anywhere">
          {displayText(listing.serviceDescription)}
        </span>
      ),
    },
  ];

  return (
    <Card size="small" title="档案资料">
      <div className="grid gap-4">
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }} items={items} />
        <section>
          <Typography.Title level={5} className="mb-2! mt-0!">
            报价档位
          </Typography.Title>
          {listing.offers?.length ? (
            <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
              {listing.offers
                .toSorted((a, b) => a.sortOrder - b.sortOrder)
                .map((offer) => (
                  <li key={offer.id ?? offer.sortOrder} className="py-1.5 text-sm">
                    {offer.label ?? "报价"} · {offer.priceAmount} {offer.currency} ·{" "}
                    {offer.serviceCount} 次
                    {offer.durationMinutes != null && ` · ${offer.durationMinutes} 分钟`}
                  </li>
                ))}
            </ul>
          ) : (
            <Typography.Text type="secondary">无报价档位</Typography.Text>
          )}
        </section>
        <section>
          <Typography.Title level={5} className="mb-2! mt-0!">
            公开联系方式
          </Typography.Title>
          {listing.contacts?.length ? (
            <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
              {listing.contacts
                .toSorted((a, b) => a.sortOrder - b.sortOrder)
                .map((contact) => (
                  <li
                    key={contact.id ?? contact.sortOrder}
                    className="wrap-anywhere py-1.5 text-sm"
                  >
                    <Space wrap size="small">
                      <Tag variant="filled">{contact.channel}</Tag>
                      <span>{contact.displayLabel ?? "未填写"}</span>
                      <Tag variant="filled" color={contact.available ? "success" : "default"}>
                        {contact.available ? "可用" : "已停用"}
                      </Tag>
                      {contact.externalUrl && (
                        <Typography.Text type="secondary">{contact.externalUrl}</Typography.Text>
                      )}
                    </Space>
                  </li>
                ))}
            </ul>
          ) : (
            <Typography.Text type="secondary">无公开联系方式</Typography.Text>
          )}
        </section>
      </div>
    </Card>
  );
}
