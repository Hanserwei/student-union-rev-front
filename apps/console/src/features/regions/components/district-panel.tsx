import { CloseOutlined, OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Space, Tag, Tooltip, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { toOrderItems } from "../../../lib/order-list";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { RowActions } from "../../../lib/row-actions";
import type { RowUpdates } from "../../../lib/use-row-updates";
import {
  type District,
  deleteDistrict,
  districtOptions,
  regionsKey,
  reorderDistricts,
  toggleDistrictStatus,
} from "../api/regions";
import { DistrictBatchActions } from "./district-batch-actions";
import { DistrictEditor } from "./district-editor";

export function DistrictPanel({
  cityCode,
  cityName,
  updates,
  onClose,
}: {
  cityCode: string;
  cityName: string;
  updates: RowUpdates<"enabled">;
  onClose: () => void;
}): ReactElement {
  const districts = useQuery(districtOptions(cityCode));
  const cache = useQueryClient();
  const { message } = App.useApp();
  const [edit, setEdit] = useState<District | "new">();
  const [reordering, setReordering] = useState(false);
  const [batchCreateOpen, setBatchCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<District>();
  const districtRows = districts.data ?? [];
  const districtSelection = useTableSelection({
    rows: districtRows,
    getRowKey: (district) => district.id ?? "",
    resetKey: cityCode,
  });
  const reorderableDistricts = districtRows.filter((d): d is District & { id: string } =>
    Boolean(d.id),
  );

  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: regionsKey });
  }

  function handleToggleStatus(district: District): void {
    void updates.submit(district.id, "enabled", async () => {
      await toggleDistrictStatus(cityCode, district);
      message.success(district.enabled ? "已停用行政区" : "已启用行政区");
      await refresh();
    });
  }

  return (
    <Card
      size="small"
      title={`${cityName} · 行政区`}
      extra={
        <Space size="small">
          {reorderableDistricts.length < 2 ? (
            <Tooltip title="至少需要 2 个行政区才可调整排序">
              <span className="inline-block">
                <Button
                  size="small"
                  autoInsertSpace={false}
                  icon={<OrderedListOutlined aria-hidden="true" />}
                  disabled
                >
                  调整排序
                </Button>
              </span>
            </Tooltip>
          ) : (
            <Button
              size="small"
              autoInsertSpace={false}
              icon={<OrderedListOutlined aria-hidden="true" />}
              onClick={() => setReordering(true)}
            >
              调整排序
            </Button>
          )}
          <Button size="small" autoInsertSpace={false} onClick={() => setBatchCreateOpen(true)}>
            批量新增
          </Button>
          <Button
            size="small"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setEdit("new")}
          >
            新增行政区
          </Button>
          <Button
            type="text"
            size="small"
            autoInsertSpace={false}
            icon={<CloseOutlined aria-hidden="true" />}
            onClick={onClose}
          >
            关闭
          </Button>
        </Space>
      }
    >
      <div className="grid min-w-0 gap-3">
        {districts.data?.map((district) => {
          const error = updates.get(district.id)?.error;
          return error ? (
            <div key={district.id} className="grid gap-1">
              <Typography.Text strong>{district.name ?? district.code}</Typography.Text>
              <ProblemNotice
                error={error}
                onRetry={() =>
                  void updates.reload(
                    district.id,
                    async () => (await districts.refetch()).isSuccess,
                  )
                }
              />
            </div>
          ) : null;
        })}
        <DistrictBatchActions
          cityCode={cityCode}
          cityName={cityName}
          selection={districtSelection}
          batchCreateOpen={batchCreateOpen}
          onCloseBatchCreate={() => setBatchCreateOpen(false)}
          onRefresh={refresh}
        />
        <DataTable
          rows={districtRows}
          rowKey={(r) => r.id ?? r.code ?? r.name ?? ""}
          selection={{
            selectedKeys: districtSelection.selectedKeys,
            onChange: districtSelection.setSelectedKeys,
            getCheckboxProps: (r) => ({ disabled: !r.id }),
          }}
          loading={districts.isPending}
          error={districts.error}
          onRetry={() => void districts.refetch()}
          emptyText="此城市尚无行政区。"
          columns={[
            {
              header: "行政区",
              cell: (d) => (
                <div>
                  <div>{d.name}</div>
                  <Typography.Text type="secondary" className="font-mono text-xs">
                    {d.code}
                  </Typography.Text>
                </div>
              ),
            },
            { header: "排序", cell: (d) => <span className="tabular-nums">{d.sortOrder}</span> },
            {
              header: "状态",
              cell: (d) => (
                <Tag variant="filled" color={d.enabled ? "success" : "default"}>
                  {d.enabled ? "启用" : "停用"}
                </Tag>
              ),
            },
            {
              header: "操作",
              cell: (d) => {
                const update = updates.get(d.id);
                return (
                  <RowActions
                    label={d.name ?? d.code ?? "行政区"}
                    disabled={!d.id || update?.blocked === true}
                    items={[
                      { label: "编辑", onClick: () => setEdit(d) },
                      {
                        label: d.enabled ? "停用" : "启用",
                        destructive: d.enabled,
                        loading: update?.pending === "enabled",
                        onClick: () => handleToggleStatus(d),
                      },
                      {
                        label: "删除",
                        destructive: true,
                        separatorBefore: true,
                        disabled: d.enabled,
                        ...(d.enabled ? { disabledReason: "请先停用后再删除" } : {}),
                        onClick: () => setDeleteTarget(d),
                      },
                    ]}
                  />
                );
              },
            },
          ]}
        />
      </div>
      {deleteTarget && (
        <ReasonDialog
          title="删除行政区"
          description={`即将永久删除「${cityName}」下的行政区「${deleteTarget.name ?? deleteTarget.code}」（${deleteTarget.code}），删除后不可恢复。`}
          onConfirm={async (reason) => {
            await deleteDistrict(cityCode, deleteTarget, reason);
            message.success("已删除行政区");
            await refresh();
          }}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {reordering && (
        <ReorderDialog
          title={`调整「${cityName}」行政区排序`}
          description="拖拽或使用快捷按钮调整该城市行政区顺序，保存后按从上到下生成连续序号。"
          key={cityCode}
          items={reorderableDistricts.map((d) => ({
            key: d.id,
            title: d.name ?? d.code ?? d.id,
            subtitle: d.code,
            badge: (
              <Tag variant="filled" color={d.enabled ? "success" : "default"} className="m-0!">
                {d.enabled ? "启用" : "停用"}
              </Tag>
            ),
            currentOrder: d.sortOrder,
            version: d.version,
          }))}
          loading={districts.isPending}
          loadError={districts.error}
          onReload={async () => {
            await districts.refetch({ throwOnError: true });
          }}
          onSave={async (ordered) => {
            await reorderDistricts(cityCode, toOrderItems(ordered));
            await refresh();
          }}
          onClose={() => setReordering(false)}
        />
      )}
      {edit && (
        <DistrictEditor
          cityCode={cityCode}
          district={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
          onRefresh={async () => {
            await refresh();
            setEdit((current) => (current === edit ? undefined : current));
          }}
        />
      )}
    </Card>
  );
}
