import { PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Button, Card, Col, Row, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { catalogPageSearch, publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { StatusBadge } from "../../../lib/status-badge";
import { collectionOptions } from "../api/collections";
import { modeLabels } from "../schemas/collection-form";

const route = getRouteApi("/admin/collections/");

export function CollectionListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const set = (s: Partial<typeof search>) =>
    void navigate({ search: { ...search, page: 0, ...s }, replace: true });
  const { cityCode, publishStatus, page, size } = search;
  const list = useQuery(
    collectionOptions({
      cityCode: cityCode || null,
      publishStatus: publishStatus || null,
      page,
      size,
    }),
  );

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          专区管理
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => void navigate({ to: "/admin/collections/new", search: { cityCode } })}
        >
          新建专区
        </Button>
      </header>
      <Card size="small">
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={8}>
            <CatalogCityField filter value={cityCode} onChange={(v) => set({ cityCode: v })} />
          </Col>
          <Col xs={24} sm={12} md={8}>
            <CatalogSelect
              label="发布状态"
              value={publishStatus}
              options={selectOptions(publishLabels, "全部状态")}
              onChange={(s) =>
                set({ publishStatus: catalogPageSearch.shape.publishStatus.parse(s) })
              }
            />
          </Col>
        </Row>
      </Card>
      <DataTable
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id ?? r.slug ?? ""}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        onReset={() => void navigate({ search: {} })}
        emptyText="没有符合条件的专区"
        pagination={{
          page,
          size,
          totalElements: list.data?.totalElements,
          revalidating: list.fetchStatus !== "idle",
          onChange: (nextPage, nextSize) => set({ page: nextPage, size: nextSize }),
        }}
        columns={[
          {
            header: "专区名称",
            cell: (r) =>
              r.id ? (
                <Link
                  className="text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/collections/$collectionId"
                  params={{ collectionId: r.id }}
                  search={{ cityCode: r.cityCode ?? cityCode }}
                >
                  {r.title ?? r.slug}
                </Link>
              ) : (
                r.title
              ),
          },
          { header: "城市", cell: (r) => r.cityCode },
          {
            header: "路径",
            cell: (r) => <Typography.Text className="font-mono text-xs">{r.slug}</Typography.Text>,
          },
          {
            header: "选档方式",
            cell: (r) => (r.ruleMode ? <Tag variant="filled">{modeLabels[r.ruleMode]}</Tag> : "—"),
          },
          {
            header: "发布状态",
            cell: (r) => <StatusBadge labels={publishLabels} value={r.publishStatus} />,
          },
          { header: "排序", cell: (r) => <span className="tabular-nums">{r.sortOrder}</span> },
        ]}
      />
    </div>
  );
}
