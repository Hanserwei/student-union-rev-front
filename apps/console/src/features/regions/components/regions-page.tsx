import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { App, Button, Card, Col, Row, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { useRowUpdates } from "../../../lib/use-row-updates";
import { type City, changeCityStatus, cityOptions, deleteCity, regionsKey } from "../api/regions";
import { CityBatchActions } from "./city-batch-actions";
import { CityEditor } from "./city-editor";
import { CityFilter } from "./city-filter";
import { CityOrderAction } from "./city-order-action";
import { DistrictPanel } from "./district-panel";
import { RegionStats } from "./region-stats";

const route = getRouteApi("/admin/regions");

export function RegionsPage(): ReactElement {
  const { cityCode, districtCity } = route.useSearch();
  const navigate = route.useNavigate();
  const cache = useQueryClient();
  const { message } = App.useApp();
  const cities = useQuery(cityOptions(cityCode));
  const [edit, setEdit] = useState<City | "new">();
  const [statusCity, setStatusCity] = useState<City>();
  const [deleteTarget, setDeleteTarget] = useState<City>();
  const districtUpdates = useRowUpdates<"enabled">();
  const cityRows = cities.data ?? [];
  const citySelection = useTableSelection({
    rows: cityRows,
    getRowKey: (city) => city.code ?? "",
    resetKey: cityCode ?? "",
  });
  const selected = cityRows.find((c) => c.code === districtCity);
  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: regionsKey });
  }

  return (
    <div className="grid gap-4">
      <header
        data-tour="regions-header"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Typography.Title level={3} className="m-0!">
          地区站点
        </Typography.Title>
        <Space size="small">
          <CityOrderAction
            key={cityCode ?? ""}
            cityCode={cityCode}
            cities={cities}
            onSaved={refresh}
          />
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setEdit("new")}
          >
            新建城市
          </Button>
        </Space>
      </header>
      <RegionStats />
      <Row gutter={[16, 16]} align="top" data-tour="regions-main">
        <Col xs={24} xl={selected?.code ? 14 : 24}>
          <Card size="small">
            <div className="grid min-w-0 gap-3">
              <CityFilter
                key={cityCode ?? ""}
                cityCode={cityCode ?? ""}
                onChange={(value) => void navigate({ search: value ? { cityCode: value } : {} })}
              />
              <CityBatchActions
                key={`batch-${citySelection.resetKey}`}
                selection={citySelection}
                activeDistrictCity={districtCity}
                onCloseDistrictPanel={() =>
                  void navigate({
                    search: (old) => ({ ...old, districtCity: undefined }),
                    replace: true,
                  })
                }
                onRefresh={refresh}
              />
              <DataTable
                rows={cityRows}
                rowKey={(r) => r.code ?? r.siteDomain ?? ""}
                selection={{
                  selectedKeys: citySelection.selectedKeys,
                  onChange: citySelection.setSelectedKeys,
                  getCheckboxProps: (r) => ({ disabled: !r.code }),
                }}
                rowClassName={(c) =>
                  c.code && c.code === selected?.code
                    ? "bg-[var(--ant-color-primary-bg)] [&>td]:bg-[var(--ant-color-primary-bg)]!"
                    : ""
                }
                loading={cities.isPending}
                error={cities.error}
                onRetry={() => void cities.refetch()}
                emptyText="未找到城市站点。"
                onReset={() => void navigate({ search: {} })}
                columns={[
                  {
                    header: "城市",
                    cell: (c) => (
                      <div>
                        <div>{c.name}</div>
                        <Typography.Text type="secondary" className="font-mono text-xs">
                          {c.code}
                        </Typography.Text>
                      </div>
                    ),
                  },
                  { header: "域名", cell: (c) => c.siteDomain },
                  {
                    header: "状态",
                    cell: (c) => (
                      <Tag variant="filled" color={c.enabled ? "success" : "default"}>
                        {c.enabled ? "已启用" : "已停用"}
                      </Tag>
                    ),
                  },
                  {
                    header: "排序",
                    cell: (c) => <span className="tabular-nums">{c.sortOrder}</span>,
                  },
                  {
                    header: "行政区",
                    cell: (c) => {
                      const isCurrent = Boolean(c.code && c.code === selected?.code);
                      return (
                        <Button
                          color="primary"
                          variant={isCurrent ? "filled" : "link"}
                          size="small"
                          autoInsertSpace={false}
                          disabled={!c.code}
                          aria-pressed={isCurrent}
                          onClick={() =>
                            void navigate({ search: (old) => ({ ...old, districtCity: c.code }) })
                          }
                        >
                          管理行政区（{c.districtCount}）
                        </Button>
                      );
                    },
                  },
                  {
                    header: "操作",
                    cell: (c) => {
                      const deleteDisabledReason = c.enabled
                        ? "请先停用站点后再删除"
                        : c.districtCount > 0
                          ? `该站点下仍有 ${c.districtCount} 个行政区，请先清理行政区后再删除`
                          : undefined;
                      return (
                        <RowActions
                          label={c.name ?? c.code ?? "城市"}
                          disabled={!c.code}
                          items={[
                            { label: "编辑", onClick: () => setEdit(c) },
                            {
                              label: c.enabled ? "停用" : "启用",
                              destructive: c.enabled,
                              onClick: () => setStatusCity(c),
                            },
                            {
                              label: "删除",
                              destructive: true,
                              separatorBefore: true,
                              disabled: Boolean(deleteDisabledReason),
                              ...(deleteDisabledReason
                                ? { disabledReason: deleteDisabledReason }
                                : {}),
                              onClick: () => setDeleteTarget(c),
                            },
                          ]}
                        />
                      );
                    },
                  },
                ]}
              />
            </div>
          </Card>
        </Col>
        {selected?.code && (
          <Col xs={24} xl={10}>
            <DistrictPanel
              key={selected.code}
              cityCode={selected.code}
              cityName={selected.name ?? selected.code}
              updates={districtUpdates}
              onClose={() =>
                void navigate({ search: (old) => ({ ...old, districtCity: undefined }) })
              }
            />
          </Col>
        )}
      </Row>
      {statusCity && (
        <ReasonDialog
          title={statusCity.enabled ? "停用站点" : "启用站点"}
          description={
            statusCity.enabled
              ? "停用后，本站点将退出公开城市列表。"
              : "启用后，本站点将对公众开放。"
          }
          onConfirm={async (reason) => {
            await changeCityStatus(statusCity, reason);
            await refresh();
          }}
          onDismiss={() => setStatusCity(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {deleteTarget && (
        <ReasonDialog
          title="删除城市"
          description={`即将永久删除城市站点「${deleteTarget.name ?? deleteTarget.code}」（${deleteTarget.code}），删除后不可恢复。`}
          onConfirm={async (reason) => {
            await deleteCity(deleteTarget, reason);
            message.success("已删除城市站点");
            if (districtCity === deleteTarget.code) {
              void navigate({
                search: (old) => ({ ...old, districtCity: undefined }),
                replace: true,
              });
            }
            await refresh();
          }}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {edit && (
        <CityEditor
          city={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
          onRefresh={async () => {
            await refresh();
            setEdit((current) => (current === edit ? undefined : current));
          }}
        />
      )}
    </div>
  );
}
