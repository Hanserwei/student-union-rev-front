import type { components } from "@student-union/api-client";
import { Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProtectedMediaPreview } from "../../../lib/protected-media-preview";

interface EvidenceProps {
  city: string;
  reportId: string;
  cityPath: boolean;
  items: readonly components["schemas"]["ReviewEvidenceSummary"][];
}

const unavailableLabels: Readonly<Record<string, string>> = {
  PURGED: "已销毁",
  DESTROYED: "已销毁",
  FAILED: "预览处理失败",
};

export function ReportEvidences({ city, cityPath, reportId, items }: EvidenceProps): ReactElement {
  const [selected, setSelected] = useState<string>();
  const active = items.find(
    (asset) => asset.assetId === selected && asset.processingStatus === "READY",
  );

  return (
    <section className="grid gap-2">
      <Typography.Title level={5} className="m-0!">
        私有审核凭证
      </Typography.Title>
      {items.length === 0 && (
        <Typography.Text type="secondary">
          暂无可用凭证，过期或已销毁的凭证不会显示。
        </Typography.Text>
      )}
      {items.map((item, index) => (
        <Space wrap size="small" className="text-sm" key={item.assetId ?? index}>
          <span>凭证 {index + 1}</span>
          {item.processingStatus === "READY" && item.assetId ? (
            <Button size="small" autoInsertSpace={false} onClick={() => setSelected(item.assetId)}>
              查看凭证 {index + 1}
            </Button>
          ) : (
            <Tag variant="filled">
              {unavailableLabels[item.processingStatus ?? ""] ?? "预览尚未就绪"}
            </Tag>
          )}
        </Space>
      ))}
      {active?.assetId && (
        <div className="grid gap-2">
          <ProtectedMediaPreview
            city={city}
            cityPath={cityPath}
            source={{ kind: "evidence", reportId, assetId: active.assetId }}
            title="私有凭证 PNG 预览"
          />
          <div>
            <Button type="text" autoInsertSpace={false} onClick={() => setSelected(undefined)}>
              关闭预览
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
