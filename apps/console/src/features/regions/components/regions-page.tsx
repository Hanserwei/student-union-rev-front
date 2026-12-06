import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { App, Button, Card, Col, Row, Skeleton, Statistic, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import {
  type City,
  changeCityStatus,
  cityOptions,
  deleteCity,
  regionStatsOptions,
  regionsKey,
} from "../api/regions";
import { CityEditor } from "./city-editor";
import { CityFilter } from "./city-filter";
import { DistrictPanel } from "./district-panel";

const route = getRouteApi("/admin/regions");

export function RegionsPage(): ReactElement {
  const { cityCode, districtCity } = route.useSearch();
  const navigate = route.useNavigate();
  const cache = useQueryClient();
  const { message } = App.useApp();
  const cities = useQuery(cityOptions(cityCode));
  const stats = useQuery(regionStatsOptions);
  const [edit, setEdit] = useState<City | "new">();
  const [statusCity, setStatusCity] = useState<City>();
  const [deleteTarget, setDeleteTarget] = useState<City>();
  const selected = cities.data?.find((c) => c.code === districtCity);

  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: regionsKey });
    setEdit(undefined);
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
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => setEdit("new")}
        >
          新建城市
        </Button>
      </header>
      {stats.isPending ? (
        <Skeleton active paragraph={{ rows: 1 }} />
      ) : stats.error ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12}>
            <Card size="small">
              <Statistic
                title="启用站点"
                value={stats.data.enabledCities}
                suffix={
                  <span className="ml-1 text-base font-normal text-[var(--ant-color-text-secondary)]">
                    / {stats.data.totalCities}
                  </span>
                }
                classNames={{ content: "tabular-nums" }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12}>
            <Card size="small">
              <Statistic
                title="启用行政区"
                value={stats.data.enabledDistricts}
                suffix={
                  <span className="ml-1 text-base font-normal text-[var(--ant-color-text-secondary)]">
                    / {stats.data.totalDistricts}
                  </span>
                }
                classNames={{ content: "tabular-nums" }}
              />
            </Card>
          </Col>
        </Row>
      )}
      <Row gutter={[16, 16]} align="top" data-tour="regions-main">
        <Col xs={24} xl={selected?.code ? 14 : 24}>
          <Card size="small">
            <div className="grid min-w-0 gap-3">
              <CityFilter
                key={cityCode ?? ""}
                cityCode={cityCode ?? ""}
                onChange={(value) => void navigate({ search: value ? { cityCode: value } : {} })}
              />
              <DataTable
                rows={cities.data ?? []}
                rowKey={(r) => r.code ?? r.siteDomain ?? ""}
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
                    cell: (c) => (
                      <Button
                        type="link"
                        size="small"
                        autoInsertSpace={false}
                        disabled={!c.code}
                        onClick={() =>
                          void navigate({ search: (old) => ({ ...old, districtCity: c.code }) })
                        }
                      >
                        管理行政区（{c.districtCount}）
                      </Button>
                    ),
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
                            { label: "编辑城市", onClick: () => setEdit(c) },
                            {
                              label: c.enabled ? "停用站点" : "启用站点",
                              destructive: c.enabled,
                              separatorBefore: true,
                              onClick: () => setStatusCity(c),
                            },
                            {
                              label: "删除城市",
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
          onRefresh={refresh}
        />
      )}
    </div>
  );
}
