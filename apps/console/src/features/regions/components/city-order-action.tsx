import { OrderedListOutlined } from "@ant-design/icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, Tag, Tooltip } from "antd";
import { type ReactElement, useState } from "react";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { type City, reorderCities } from "../api/regions";

interface Props {
  cityCode: string | undefined;
  cities: UseQueryResult<City[]>;
  onSaved: () => Promise<void>;
}

export function CityOrderAction({ cityCode, cities, onSaved }: Props): ReactElement {
  const [reordering, setReordering] = useState(false);
  const reorderableCities = (cities.data ?? []).filter((c): c is City & { code: string } =>
    Boolean(c.code),
  );
  const reorderDisabledReason = cityCode
    ? "请先清空城市筛选再调整全局城市排序"
    : reorderableCities.length < 2
      ? "至少需要 2 个城市才可调整排序"
      : undefined;

  return (
    <>
      <Tooltip title={reorderDisabledReason}>
        <span className="inline-block">
          <Button
            autoInsertSpace={false}
            icon={<OrderedListOutlined aria-hidden="true" />}
            disabled={Boolean(reorderDisabledReason)}
            onClick={() => setReordering(true)}
          >
            调整排序
          </Button>
        </span>
      </Tooltip>
      {reordering && (
        <ReorderDialog
          title="调整城市排序"
          description="拖拽或使用快捷按钮调整城市站点展示顺序，保存后按从上到下生成连续序号。"
          items={reorderableCities.map((c) => ({
            key: c.code,
            title: c.name ?? c.code,
            subtitle: `${c.code} · ${c.siteDomain ?? ""}`,
            badge: (
              <Tag variant="filled" color={c.enabled ? "success" : "default"} className="m-0!">
                {c.enabled ? "已启用" : "已停用"}
              </Tag>
            ),
            currentOrder: c.sortOrder,
            version: c.version,
          }))}
          loading={cities.isPending}
          loadError={cities.error}
          onReload={async () => {
            await cities.refetch({ throwOnError: true });
          }}
          onSave={async (ordered) => {
            await reorderCities(
              ordered.map(({ item, sortOrder }) => ({
                code: item.key,
                expectedVersion: item.version,
                sortOrder,
              })),
            );
            await onSaved();
          }}
          onClose={() => setReordering(false)}
        />
      )}
    </>
  );
}
