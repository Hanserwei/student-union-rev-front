import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { type ReactElement, useState } from "react";
import { ProtectedMediaPreview } from "../../../lib/protected-media-preview";

interface EvidenceProps {
  city: string;
  reportId: string;
  cityPath: boolean;
  items: readonly components["schemas"]["ReviewEvidenceSummary"][];
}
export function ReportEvidences({ city, cityPath, reportId, items }: EvidenceProps): ReactElement {
  const [selected, setSelected] = useState<string>();
  const active = items.find(
    (asset) => asset.assetId === selected && asset.processingStatus === "READY",
  );
  return (
    <section className="grid gap-2">
      <h3 className="font-semibold">私有审核凭证</h3>
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">暂无可用凭证，过期或已销毁的凭证不会显示。</p>
      )}
      {items.map((item, index) => (
        <div className="flex flex-wrap items-center gap-3 text-sm" key={item.assetId ?? index}>
          <span>凭证 {index + 1}</span>
          {item.processingStatus === "READY" && item.assetId ? (
            <Button size="sm" variant="outline" onClick={() => setSelected(item.assetId)}>
              查看凭证 {index + 1}
            </Button>
          ) : (
            <span className="text-muted-foreground">
              {{ PURGED: "已销毁", DESTROYED: "已销毁", FAILED: "预览处理失败" }[
                item.processingStatus ?? ""
              ] ?? "预览尚未就绪"}
            </span>
          )}
        </div>
      ))}
      {active?.assetId && (
        <>
          <ProtectedMediaPreview
            city={city}
            cityPath={cityPath}
            source={{ kind: "evidence", reportId, assetId: active.assetId }}
            title="私有凭证 PNG 预览"
          />
          <Button variant="ghost" onClick={() => setSelected(undefined)}>
            关闭预览
          </Button>
        </>
      )}
    </section>
  );
}
