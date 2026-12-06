import type { components } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { Space, Tag } from "antd";
import { type ReactElement, useState } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { publishLabels } from "../../../lib/catalog-search";
import { toOrderItems } from "../../../lib/order-list";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { StatusBadge } from "../../../lib/status-badge";
import { cityCollectionsAllOptions, reorderCollections } from "../api/collections";
import { modeLabels } from "../schemas/collection-form";

type CollectionRow = components["schemas"]["AdminCollectionRow"];

interface CollectionReorderDialogProps {
  initialCityCode: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

/**
 * 同城专区排序弹窗：允许在弹窗顶部切换城市，拉取该城市全部专区（含草稿与已发布）后统一重排。
 */
export function CollectionReorderDialog({
  initialCityCode,
  onClose,
  onSaved,
}: CollectionReorderDialogProps): ReactElement {
  const [cityCode, setCityCode] = useState(initialCityCode);
  const query = useQuery(cityCollectionsAllOptions(cityCode));
  const rows = (query.data ?? []).filter((r): r is CollectionRow & { id: string } => Boolean(r.id));

  return (
    <ReorderDialog
      title="调整专区排序"
      description="仅调整所选城市内的专区顺序，保存后按从上到下生成连续序号。"
      key={cityCode}
      renderHeader={(locked) => (
        <CatalogCityField locked={locked} value={cityCode} onChange={setCityCode} />
      )}
      items={rows.map((r) => ({
        key: r.id,
        title: r.title ?? r.slug ?? r.id,
        subtitle: r.slug,
        badge: (
          <Space size={4}>
            {r.ruleMode && (
              <Tag variant="filled" className="m-0!">
                {modeLabels[r.ruleMode]}
              </Tag>
            )}
            <StatusBadge labels={publishLabels} value={r.publishStatus} />
          </Space>
        ),
        currentOrder: r.sortOrder,
        version: r.version,
      }))}
      loading={Boolean(cityCode) && query.isPending}
      loadError={cityCode ? query.error : undefined}
      onReload={
        cityCode
          ? async () => {
              await query.refetch({ throwOnError: true });
            }
          : undefined
      }
      emptyDescription={
        cityCode ? "该城市暂无专区。" : "请先在上方选择具体城市，再调整该城市的专区排序。"
      }
      onSave={async (ordered) => {
        if (!cityCode) return;
        await reorderCollections(cityCode, toOrderItems(ordered));
        await onSaved();
      }}
      onClose={onClose}
    />
  );
}
