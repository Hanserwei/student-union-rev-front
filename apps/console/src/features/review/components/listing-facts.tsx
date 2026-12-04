import type { components } from "@student-union/api-client";
import { Card } from "@student-union/ui";
import type { ReactElement } from "react";
import { complianceLabels, publishLabels } from "../schemas/queue";
import { statusLabel } from "./status-label";

interface FactsProps {
  listing: components["schemas"]["AdminListingDetail"];
}
export function ListingFacts({ listing }: FactsProps): ReactElement {
  const facts = [
    ["档案编号", listing.displayCode],
    ["花名", listing.stageName],
    ["历史编号", listing.aliases?.join("、")],
    ["城市 / 行政区", [listing.cityCode, listing.districtId].filter(Boolean).join(" / ")],
    ["地标", listing.landmark],
    ["年龄", listing.age],
    ["身高", listing.heightCm != null ? `${listing.heightCm} cm` : null],
    ["体重", listing.weightDescription],
    ["罩杯", listing.cupDescription],
    ["认证日期", listing.publicVerifiedOn],
    [
      "营业状态",
      statusLabel(
        { OPEN: "营业中", RESTING: "休息中", UNKNOWN: "待确认" },
        listing.availabilityStatus,
      ),
    ],
    ["发布状态", statusLabel(publishLabels, listing.publishStatus)],
    ["合规状态", statusLabel(complianceLabels, listing.complianceStatus)],
    ["资料简介", listing.profileSummary],
    ["服务说明", listing.serviceDescription],
    ["标签 ID", listing.tagIds?.join("、")],
  ];
  return (
    <Card className="grid gap-4">
      <h2 className="font-semibold">档案资料</h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">
              {value || value === 0 ? value : "—"}
            </dd>
          </div>
        ))}
      </dl>
      <section>
        <h3 className="mb-2 text-sm font-semibold">报价档位</h3>
        {listing.offers?.length ? (
          <ul className="divide-y">
            {listing.offers
              .toSorted((a, b) => a.sortOrder - b.sortOrder)
              .map((o) => (
                <li key={o.id ?? o.sortOrder} className="py-1 text-sm">
                  {o.label ?? "报价"} · {o.priceAmount} {o.currency} · {o.serviceCount} 次{" "}
                  {o.durationMinutes != null && ` · ${o.durationMinutes} 分钟`}
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">无报价档位</p>
        )}
      </section>
      <section>
        <h3 className="mb-2 text-sm font-semibold">公开联系方式</h3>
        {listing.contacts?.length ? (
          <ul className="divide-y">
            {listing.contacts
              .toSorted((a, b) => a.sortOrder - b.sortOrder)
              .map((c) => (
                <li key={c.id ?? c.sortOrder} className="wrap-anywhere py-1 text-sm">
                  {c.channel} · {c.displayLabel ?? "未填写"} · {c.available ? "可用" : "已停用"}{" "}
                  {c.externalUrl}
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">无公开联系方式</p>
        )}
      </section>
    </Card>
  );
}
